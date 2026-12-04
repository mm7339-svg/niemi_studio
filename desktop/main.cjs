const { app, BrowserWindow, Menu, ipcMain, net, protocol, shell } = require('electron');
const { spawn } = require('node:child_process');
const { createInterface } = require('node:readline');
const { resolve, join, sep } = require('node:path');
const { pathToFileURL } = require('node:url');

protocol.registerSchemesAsPrivileged([{ scheme: 'niemi', privileges: {
  standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true,
} }]);

const commands = new Set(['scan', 'open', 'close', 'editor', 'state', 'process']);
const pending = new Map();
let host = null;
let serial = 0;

function startHost() {
  if (host) return host;
  const directory = app.isPackaged ? join(process.resourcesPath, 'plugin-host') : join(__dirname, 'native-bin');
  const binary = join(directory, 'NiemiPluginHost' + (process.platform === 'win32' ? '.exe' : ''));
  const proc = spawn(binary, [], { windowsHide: true, stdio: ['pipe', 'pipe', 'inherit'] });
  host = proc;
  const fail = error => {
    if (host !== proc) return;
    host = null;
    for (const entry of pending.values()) {
      clearTimeout(entry.timer);
      entry.reject(error);
    }
    pending.clear();
  };
  proc.on('error', fail);
  proc.stdin.on('error', fail);
  proc.on('exit', () => fail(new Error('플러그인 호스트가 종료되었습니다.')));
  createInterface({ input: proc.stdout }).on('line', line => {
    if (!line.startsWith('NIEMI ')) return;
    let reply;
    try { reply = JSON.parse(line.slice(6)); } catch { return; }
    const entry = pending.get(reply.id);
    if (!entry) return;
    pending.delete(reply.id);
    clearTimeout(entry.timer);
    if (reply.error) entry.reject(new Error(reply.error));
    else entry.resolve(reply.value);
  });
  return proc;
}

function request(command, args) {
  if (!commands.has(command) || !args || typeof args !== 'object') throw new Error('지원하지 않는 플러그인 요청입니다.');
  if (pending.size >= 128) throw new Error('플러그인 호스트가 응답하지 않습니다.');
  const id = ++serial;
  const line = JSON.stringify({ id, command, args });
  if (line.length > 12 * 1024 * 1024) throw new Error('플러그인 상태가 너무 큽니다.');
  const proc = startHost();
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error('플러그인 응답 시간이 초과되었습니다.'));
    }, (command === 'scan' || command === 'open') ? 180000 : command === 'process' ? 2000 : 20000);
    pending.set(id, { resolve, reject, timer });
    proc.stdin.write(line + '\n');
  });
}

function installDesktopMenu() {
  const fileActions = [
    ['새 프로젝트', 'ngNewProject', 'CommandOrControl+N'],
    ['저장', 'ngExport', 'CommandOrControl+S'],
    ['다른 이름으로 저장', 'ngSaveAs', 'CommandOrControl+Shift+S'],
    ['오디오로 저장', 'ngAudioSave'],
    ['프로젝트 불러오기', 'ngLoad', 'CommandOrControl+O'],
  ];
  const fileMenu = fileActions.map(([label, buttonId, accelerator]) => ({
    label,
    accelerator,
    click(_item, window) {
      if (!window || window.webContents.isLoadingMainFrame() ||
          !window.webContents.getURL().startsWith('niemi://studio/')) return;
      const action = `() => {
        const button = document.getElementById(${JSON.stringify(buttonId)});
        if (button && !button.disabled && !button.closest('[inert]') && !document.querySelector('dialog:modal')) button.click();
      }`;
      // Preserve the menu click's user activation for native file pickers.
      window.webContents.executeJavaScript(`(${action})()`, true).catch(error => console.warn(error.message));
    },
  }));
  const mac = process.platform === 'darwin';
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    ...(mac ? [{ role: 'appMenu' }] : []),
    { label: '파일', submenu: mac ? fileMenu : [...fileMenu, { type: 'separator' }, { role: 'quit', label: '종료' }] },
    { role: 'editMenu', label: '편집' },
    { role: 'viewMenu', label: '보기' },
    { role: 'windowMenu', label: '창' },
  ]));
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1400, height: 900,
    webPreferences: { preload: join(__dirname, 'preload.cjs'), contextIsolation: true, sandbox: true, nodeIntegration: false },
  });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith('niemi://studio/')) event.preventDefault();
  });
  win.loadURL('niemi://studio/index.html');
}

app.whenReady().then(() => {
  const directory = resolve(app.isPackaged ? join(process.resourcesPath, 'studio') : join(__dirname, '..', 'dist'));
  protocol.handle('niemi', async request => {
    const url = new URL(request.url);
    if (url.hostname !== 'studio') return new Response(null, { status: 404 });
    const file = resolve(directory, '.' + decodeURIComponent(url.pathname));
    if (!file.startsWith(directory + sep)) return new Response(null, { status: 404 });
    return net.fetch(pathToFileURL(file).href);
  });
  ipcMain.handle('niemi:open-chat-link', async (event, value) => {
    if (event.senderFrame !== event.sender.mainFrame || !event.senderFrame.url.startsWith('niemi://studio/')) {
      throw new Error('허용되지 않는 링크 요청입니다.');
    }
    if (typeof value !== 'string' || value.length > 2048) throw new Error('잘못된 링크입니다.');
    const url = new URL(value);
    if (!['http:', 'https:'].includes(url.protocol) || !url.hostname) throw new Error('지원하지 않는 주소입니다.');
    await shell.openExternal(url.href);
  });
  ipcMain.handle('niemi:plugin', (event, command, args) => {
    if (event.senderFrame !== event.sender.mainFrame || !event.senderFrame.url.startsWith('niemi://studio/')) {
      throw new Error('허용되지 않은 플러그인 요청입니다.');
    }
    return request(command, args);
  });
  if (process.platform === 'win32' || process.platform === 'darwin') installDesktopMenu();
  createWindow();
});
app.on('window-all-closed', () => app.quit());
app.on('before-quit', () => host?.kill());

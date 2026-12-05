const { app, BrowserWindow, dialog, Menu, ipcMain, net, protocol, shell } = require('electron');
const { spawn } = require('node:child_process');
const { readFileSync, writeFileSync } = require('node:fs');
const { createInterface } = require('node:readline');
const { resolve, join, sep } = require('node:path');
const { pathToFileURL } = require('node:url');
const { studioRenderer } = require('./studio-renderer.cjs');
const { browserHost } = require('./browser-host.cjs');

protocol.registerSchemesAsPrivileged([{ scheme: 'niemi', privileges: {
  standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true,
} }]);

const commands = new Set(['scan', 'open', 'close', 'editor', 'state', 'programs', 'setProgram', 'process']);
const pending = new Map();
let host = null;
let browserService;
let studioDirectory;

function studioRequest(command, args) {
  return request(command, command === 'scan' ? { folders: pluginFolders() } : args);
}

async function openBrowserHost() {
  if (!browserService) {
    browserService = browserHost(studioDirectory, studioRequest);
    browserService.catch(() => { browserService = undefined; });
  }
  const service = await browserService;
  await shell.openExternal(service.url());
}
let serial = 0;
const MAX_PLUGIN_FOLDERS = 16;
function pluginFoldersFile() { return join(app.getPath('userData'), 'plugin-folders.json'); }
function pluginFolders() {
  try {
    const saved = JSON.parse(readFileSync(pluginFoldersFile(), 'utf8'));
    if (Array.isArray(saved)) return saved.filter(path => typeof path === 'string').slice(0, MAX_PLUGIN_FOLDERS);
  } catch {}
  return [];
}

function startHost() {
  if (host) return host;
  const directory = app.isPackaged ? join(process.resourcesPath, 'plugin-host') : join(__dirname, 'native-bin');
  const binary = join(directory, 'NiemiPluginHost' + (process.platform === 'win32' ? '.exe' : ''));
  const proc = spawn(binary, [], { windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
  let diagnostics = '';
  proc.stderr.setEncoding('utf8');
  proc.stderr.on('data', chunk => { diagnostics = (diagnostics + chunk).slice(-2048); });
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
  proc.on('error', error => fail(new Error('플러그인 호스트 실행 실패 · ' + (error.code || error.message))));
  proc.stdin.on('error', fail);
  proc.on('close', (code, signal) => {
    const detail = diagnostics.trim().split(/\r?\n/).at(-1);
    fail(new Error('플러그인 호스트가 종료되었습니다 (' + (signal || code) + ')' + (detail ? ' · ' + detail : '')));
  });
  createInterface({ input: proc.stdout }).on('line', line => {
    if (line.startsWith('NIEMI_KEY ')) {
      try {
        const key = JSON.parse(line.slice(10));
        if (key.instance.startsWith('web-')) browserService?.then(service => service.key(key), () => {});
        else for (const window of BrowserWindow.getAllWindows())
          if (window.webContents.getURL().startsWith('niemi://studio/')) window.webContents.send('niemi:plugin-key', key);
      } catch {}
      return;
    }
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
  const hostArgs = command === 'open' ? { ...args, folders: pluginFolders() } : args;
  const line = JSON.stringify({ id, command, args: hostArgs });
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

async function addPluginFolder(window) {
  const options = { title: 'VST3 폴더 추가', properties: ['openDirectory'] };
  const { canceled, filePaths } = await (window ? dialog.showOpenDialog(window, options) : dialog.showOpenDialog(options));
  if (canceled || !filePaths[0]) return;
  const folders = pluginFolders();
  if (!folders.includes(filePaths[0])) {
    if (folders.length >= MAX_PLUGIN_FOLDERS) throw new Error('플러그인 폴더는 최대 16개까지 지정할 수 있습니다.');
    writeFileSync(pluginFoldersFile(), JSON.stringify([...folders, filePaths[0]]));
  }
  const message = { message: 'VST3 폴더를 등록했습니다.', detail: '플러그인 추가 창에서 다시 검색을 누르세요.' };
  await (window ? dialog.showMessageBox(window, message) : dialog.showMessageBox(message));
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
    { label: '플러그인', submenu: [{
      label: 'VST3 폴더 추가…',
      click(_item, window) {
        addPluginFolder(window).catch(error => dialog.showErrorBox('VST3 폴더 추가 실패', error.message));
      },
    }, {
      label: '브라우저용 플러그인 호스트 열기…',
      click() {
        openBrowserHost().catch(error => dialog.showErrorBox('브라우저 호스트 시작 실패', error.message));
      },
    }] },
    { label: '옵션', submenu: [{
      label: '드라이버 및 레이턴시 설정…',
      click(_item, window) {
        if (!window || !window.webContents.getURL().startsWith('niemi://studio/')) return;
        window.webContents.executeJavaScript("window.dispatchEvent(new Event('niemi:audio-options'))").catch(console.warn);
      },
    }] },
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
  studioDirectory = directory;
  const renderer = studioRenderer(directory);
  protocol.handle('niemi', async request => {
    const url = new URL(request.url);
    if (url.hostname !== 'studio') return new Response(null, { status: 404 });
    if (url.pathname === '/index.html') return new Response(renderer, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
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
    return studioRequest(command, args);
  });
  if (process.platform === 'win32' || process.platform === 'darwin') installDesktopMenu();
  createWindow();
  if (process.argv.includes('--plugin-host')) {
    openBrowserHost().catch(error => { dialog.showErrorBox('브라우저 호스트 시작 실패', error.message); app.quit(); });
  }
});
app.on('window-all-closed', () => app.quit());
app.on('before-quit', () => { browserService?.then(service => service.close(), () => {}); host?.kill(); });

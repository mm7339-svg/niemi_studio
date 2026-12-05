const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('niemiNativePlugins', Object.freeze({
  request: (command, args = {}) => ipcRenderer.invoke('niemi:plugin', command, args),
  onKey: handler => ipcRenderer.on('niemi:plugin-key', (_event, key) => handler(key)),
}));

contextBridge.exposeInMainWorld('niemiChatLinks', Object.freeze({
  open: url => ipcRenderer.invoke('niemi:open-chat-link', url),
}));

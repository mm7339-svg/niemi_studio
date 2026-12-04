const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('niemiNativePlugins', Object.freeze({
  request: (command, args = {}) => ipcRenderer.invoke('niemi:plugin', command, args),
}));

contextBridge.exposeInMainWorld('niemiChatLinks', Object.freeze({
  open: url => ipcRenderer.invoke('niemi:open-chat-link', url),
}));

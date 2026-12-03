const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('niemiNativePlugins', Object.freeze({
  request: (command, args = {}) => ipcRenderer.invoke('niemi:plugin', command, args),
}));

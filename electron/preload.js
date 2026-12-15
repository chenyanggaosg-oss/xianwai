const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('xwNative', {
  setFullscreen: v => ipcRenderer.send('xw:fullscreen', v),
  quit: () => ipcRenderer.send('xw:quit'),
  achievement: id => ipcRenderer.send('xw:achievement', id),
});

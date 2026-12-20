const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('dictation', {
  isReady: () => ipcRenderer.invoke('dictation:ready'),
  transcribe: samples => ipcRenderer.invoke('dictation:transcribe', samples),
  copy: text => ipcRenderer.invoke('dictation:copy', text)
})

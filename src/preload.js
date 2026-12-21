const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('dictation', {
  isReady: () => ipcRenderer.invoke('dictation:ready'),
  transcribe: samples => ipcRenderer.invoke('dictation:transcribe', samples),
  indicate: (phase, message) => ipcRenderer.send('indicator:update', phase, message),
  onCancel: callback => ipcRenderer.on('dictation:cancel', () => callback()),
  copy: text => ipcRenderer.invoke('dictation:copy', text)
})

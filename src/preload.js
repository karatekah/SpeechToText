const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('dictation', {
  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: values => ipcRenderer.invoke('settings:save', values),
  prepare: () => ipcRenderer.invoke('dictation:prepare'),
  transcribe: samples => ipcRenderer.invoke('dictation:transcribe', samples),
  indicate: (phase, message) => ipcRenderer.send('indicator:update', phase, message),
  onCancel: callback => ipcRenderer.on('dictation:cancel', () => callback()),
  onToggle: callback => ipcRenderer.on('dictation:toggle', () => callback()),
  copy: text => ipcRenderer.invoke('dictation:copy', text)
})

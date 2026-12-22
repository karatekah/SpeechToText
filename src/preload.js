const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('dictation', {
  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: values => ipcRenderer.invoke('settings:save', values),
  isReady: () => ipcRenderer.invoke('dictation:ready'),
  transcribe: samples => ipcRenderer.invoke('dictation:transcribe', samples),
  indicate: (phase, message) => ipcRenderer.send('indicator:update', phase, message),
  onCancel: callback => ipcRenderer.on('dictation:cancel', () => callback()),
  onToggle: callback => ipcRenderer.on('dictation:toggle', () => callback()),
  onShortcut: callback => ipcRenderer.on('dictation:shortcut', (_, info) => callback(info)),
  copy: text => ipcRenderer.invoke('dictation:copy', text)
})

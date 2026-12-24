const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('dictation', {
  onAssistant: callback => ipcRenderer.on('assistant:toggle', () => callback()),
  assistantOpen: open => ipcRenderer.send('assistant:open', open),
  showAssistant: () => ipcRenderer.send('assistant:show'),
  assist: (instruction, source) => ipcRenderer.invoke('assistant:run', instruction, source),
  instruction: samples => ipcRenderer.invoke('assistant:transcribe', samples),
  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: values => ipcRenderer.invoke('settings:save', values),
  listModels: () => ipcRenderer.invoke('models:list'),
  listTextModels: () => ipcRenderer.invoke('ollama:list'),
  installModel: id => ipcRenderer.invoke('models:install', id),
  cancelDownload: id => ipcRenderer.send('models:cancel', id),
  removeModel: id => ipcRenderer.invoke('models:remove', id),
  onProgress: callback => ipcRenderer.on('models:progress', (_, id, percent) => callback(id, percent)),
  prepare: () => ipcRenderer.invoke('dictation:prepare'),
  transcribe: samples => ipcRenderer.invoke('dictation:transcribe', samples),
  onImproving: callback => ipcRenderer.on('dictation:improving', () => callback()),
  indicate: (phase, message) => ipcRenderer.send('indicator:update', phase, message),
  onCancel: callback => ipcRenderer.on('dictation:cancel', () => callback()),
  onToggle: callback => ipcRenderer.on('dictation:toggle', () => callback()),
  copy: text => ipcRenderer.invoke('dictation:copy', text)
})

const { app, BrowserWindow, clipboard, Menu } = require('electron')
const path = require('node:path')
const { isReady, transcribe } = require('./transcriber')

app.whenReady().then(() => {
  Menu.setApplicationMenu(null)
  const window = new BrowserWindow({
    width: 480,
    height: 456,
    minWidth: 360,
    minHeight: 384,
    backgroundColor: '#f7f8fc',
    titleBarStyle: 'hidden',
    titleBarOverlay: { color: '#f7f8fc', symbolColor: '#22243b', height: 46 },
    webPreferences: { spellcheck: false, preload: path.join(__dirname, 'preload.js') }
  })

  const page = window.webContents
  page.setWindowOpenHandler(() => ({ action: 'deny' }))
  page.on('will-navigate', event => event.preventDefault())
  page.session.setPermissionRequestHandler((sender, permission, respond, details) => {
    respond(sender === page && permission === 'media' &&
      details.mediaTypes?.length === 1 && details.mediaTypes[0] === 'audio')
  })

  page.ipc.handle('dictation:ready', isReady)
  page.ipc.handle('dictation:transcribe', (_, samples) => transcribe(samples))
  page.ipc.handle('dictation:copy', (_, text) => {
    if (typeof text !== 'string') throw new TypeError('Expected plain text')
    clipboard.writeText(text)
  })

  window.loadFile(path.join(__dirname, 'index.html'))
})

app.on('window-all-closed', () => app.quit())

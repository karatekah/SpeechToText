const { app, BrowserWindow, Menu } = require('electron')
const path = require('node:path')

app.whenReady().then(() => {
  Menu.setApplicationMenu(null)
  const window = new BrowserWindow({
    width: 480,
    height: 246,
    minWidth: 360,
    minHeight: 234,
    backgroundColor: '#f7f8fc',
    titleBarStyle: 'hidden',
    titleBarOverlay: { color: '#f7f8fc', symbolColor: '#22243b', height: 46 },
    webPreferences: { spellcheck: false }
  })

  const page = window.webContents
  page.setWindowOpenHandler(() => ({ action: 'deny' }))
  page.on('will-navigate', event => event.preventDefault())
  page.session.setPermissionRequestHandler((sender, permission, respond, details) => {
    respond(sender === page && permission === 'media' &&
      details.mediaTypes?.length === 1 && details.mediaTypes[0] === 'audio')
  })

  window.loadFile(path.join(__dirname, 'index.html'))
})

app.on('window-all-closed', () => app.quit())

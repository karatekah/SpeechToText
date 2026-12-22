const { app, BrowserWindow, clipboard, globalShortcut, Menu, screen } = require('electron')
const path = require('node:path')
const { isReady, transcribe } = require('./transcriber')
const { openInput } = require('./windows')
const { createDictation } = require('./dictation')
const { readPreferences, savePreferences } = require('./preferences')

const shortcut = 'Control+Shift+Space'

app.whenReady().then(async () => {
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

  // An owned window would disappear when the main window is minimized.
  const indicator = new BrowserWindow({
    width: 304,
    height: 58,
    show: false,
    frame: false,
    transparent: true,
    resizable: false,
    focusable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    webPreferences: { preload: path.join(__dirname, 'indicator.js') }
  })

  const page = window.webContents
  for (const contents of [page, indicator.webContents]) {
    contents.setWindowOpenHandler(() => ({ action: 'deny' }))
    contents.on('will-navigate', event => event.preventDefault())
  }
  page.session.setPermissionRequestHandler((sender, permission, respond, details) => {
    respond(sender === page && permission === 'media' &&
      details.mediaTypes?.length === 1 && details.mediaTypes[0] === 'audio')
  })

  const input = openInput()
  const dictation = createDictation(input, transcribe)
  const preferencesFile = path.join(app.getPath('userData'), 'preferences.json')
  let preferences = readPreferences(preferencesFile)
  page.ipc.handle('settings:get', () => preferences)
  page.ipc.handle('settings:save', (_, values) => {
    preferences = savePreferences(preferencesFile, values)
    return preferences
  })
  page.ipc.handle('dictation:ready', () => {
    dictation.start(false)
    return isReady()
  })
  page.ipc.handle('dictation:transcribe', (_, samples) => dictation.finish(samples))
  page.ipc.handle('dictation:copy', (_, text) => {
    if (typeof text !== 'string') throw new TypeError('Expected plain text')
    clipboard.writeText(text)
  })

  let hideTimer
  page.ipc.on('indicator:update', (_, phase, message) => {
    if (phase === 'idle' || phase === 'error') dictation.reset()
    clearTimeout(hideTimer)
    if (phase === 'idle' || phase === 'starting' || (phase === 'error' && window.isFocused())) {
      indicator.hide()
      return
    }
    if (!indicator.isVisible()) {
      const area = screen.getDisplayNearestPoint(screen.getCursorScreenPoint()).workArea
      const [width, height] = indicator.getSize()
      indicator.setPosition(area.x + Math.round((area.width - width) / 2), area.y + area.height - height - 24)
      indicator.showInactive()
    }
    indicator.webContents.send('indicator:display', phase, message)
    if (phase === 'error') hideTimer = setTimeout(() => indicator.hide(), 4000)
  })
  indicator.webContents.ipc.on('indicator:cancel', () => page.send('dictation:cancel'))
  page.on('render-process-gone', () => {
    dictation.reset()
    indicator.hide()
  })
  window.on('closed', () => {
    dictation.reset()
    input.close()
    clearTimeout(hideTimer)
    indicator.destroy()
  })

  await indicator.loadFile(path.join(__dirname, 'indicator.html'))
  const registered = globalShortcut.register(shortcut, () => {
    if (page.isDestroyed() || page.isLoading()) return
    dictation.start(preferences.autoInsert && !window.isFocused())
    page.send('dictation:toggle')
  })
  page.on('did-finish-load', () => page.send('dictation:shortcut', { shortcut, registered }))
  window.loadFile(path.join(__dirname, 'index.html'))
})

app.on('window-all-closed', () => app.quit())
app.on('will-quit', () => globalShortcut.unregisterAll())

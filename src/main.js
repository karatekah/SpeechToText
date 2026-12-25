const { app, BrowserWindow, clipboard, globalShortcut, Menu, screen } = require('electron')
const path = require('node:path')
const { checkRecognition, transcribe } = require('./transcriber')
const { library, languages } = require('./models')
const { openInput } = require('./windows')
const { createDictation } = require('./dictation')
const { createOllama } = require('./ollama')
const { selectProfile, openSettings, modifiers, keys } = require('./preferences')
const { attachTray } = require('./tray')

if (!app.commandLine.hasSwitch('user-data-dir')) {
  const current = app.getPath('userData')
  const profile = selectProfile(app.getPath('appData'), current)
  if (profile !== current) {
    app.setPath('userData', profile)
    app.setPath('sessionData', profile)
  }
}

if (app.requestSingleInstanceLock()) app.whenReady().then(start)
else app.quit()

async function start() {
  Menu.setApplicationMenu(null)
  const window = new BrowserWindow({
    width: 480,
    height: 456,
    minWidth: 360,
    minHeight: 384,
    icon: path.join(__dirname, 'tapbeak.ico'),
    backgroundColor: '#f6f9fc',
    titleBarStyle: 'hidden',
    titleBarOverlay: { color: '#f6f9fc', symbolColor: '#191b24', height: 46 },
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
  const ollama = createOllama()
  const dictation = createDictation(input, transcribe, (text, options, signal) => {
    page.send('dictation:improving')
    return ollama.improve(text, options, signal)
  })
  const preferencesFile = path.join(app.getPath('userData'), 'preferences.json')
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
  let assistantOpen = false
  let request
  function closeAssistant() {
    assistantOpen = false
    request?.abort()
    request = undefined
  }
  page.ipc.on('assistant:open', (_, open) => {
    if (open) assistantOpen = true
    else closeAssistant()
  })
  page.on('did-start-loading', closeAssistant)
  page.on('render-process-gone', closeAssistant)
  window.on('closed', closeAssistant)
  const settings = openSettings(preferencesFile, globalShortcut, () => {
    if (assistantOpen || page.isDestroyed() || page.isLoading()) return
    const options = settings.get()
    dictation.start(options.autoInsert && !window.isFocused(), options)
    page.send('dictation:toggle')
  }, () => {
    if (page.isDestroyed() || page.isLoading()) return
    page.send('assistant:toggle')
  })
  page.ipc.on('assistant:show', () => {
    if (window.isMinimized()) window.restore()
    window.show()
    window.focus()
  })
  page.ipc.handle('assistant:run', async (_, instruction, source) => {
    const { textModel } = settings.get()
    if (!textModel) return { error: 'missing' }
    if (!assistantOpen || request) return { error: 'failed' }
    const controller = new AbortController()
    request = controller
    try {
      return { text: await ollama.assist(instruction, source, textModel, controller.signal) }
    } catch {
      return { error: 'failed' }
    } finally {
      if (request === controller) request = undefined
    }
  })
  page.ipc.handle('assistant:transcribe', async (_, samples) => ({
    text: await transcribe(samples, settings.get())
  }))
  const setTray = attachTray(window)
  setTray(settings.get().closeToTray)
  page.ipc.handle('settings:get', () => ({ ...settings.get(), modifiers, keys, languages,
    packaged: app.isPackaged, configure: app.isPackaged && process.argv.includes('--configure') }))
  page.ipc.handle('settings:save', async (_, values) => {
    if (values.model !== settings.get().model && !await library.installed(values.model)) {
      return { error: 'model' }
    }
    const saved = settings.save(values)
    if (saved && !saved.error) setTray(saved.closeToTray)
    return saved
  })
  page.ipc.handle('models:list', () => library.list())
  page.ipc.handle('ollama:list', () => ollama.list().catch(() => null))
  page.ipc.handle('models:install', async (_, id) => {
    try {
      await library.install(id, percent => {
        if (!page.isDestroyed()) page.send('models:progress', id, percent)
      })
      return 'installed'
    } catch (error) {
      if (error.name === 'AbortError') return 'cancelled'
      return error.code === 'ENOSPC' ? 'storage' : 'failed'
    }
  })
  page.ipc.on('models:cancel', (_, id) => library.cancel(id))
  app.once('before-quit', event => {
    const cleanup = library.cancel()
    if (!cleanup) return
    event.preventDefault()
    cleanup.then(() => app.quit())
  })
  page.ipc.handle('models:remove', (_, id) => library.remove(id, settings.get().model))
  page.ipc.handle('dictation:prepare', async () => {
    const { model, microphoneId } = dictation.start(false, settings.get())
    return { ...await checkRecognition(model), microphoneId }
  })
  window.loadFile(path.join(__dirname, 'index.html'))
}

app.on('window-all-closed', () => app.quit())
app.on('will-quit', () => globalShortcut.unregisterAll())

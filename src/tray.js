const { app, Menu, Tray } = require('electron')
const path = require('node:path')

function attachTray(window) {
  const spanish = app.getLocale().startsWith('es')
  let tray

  function showWindow() {
    if (window.isMinimized()) window.restore()
    window.show()
    window.focus()
  }

  function removeTray() {
    tray?.destroy()
    tray = undefined
  }

  app.on('second-instance', showWindow)
  app.on('before-quit', removeTray)
  window.on('closed', removeTray)
  window.on('close', event => {
    if (!tray || window.webContents.isCrashed()) return
    event.preventDefault()
    window.hide()
  })

  return function setTray(enabled) {
    if (!enabled) return removeTray()
    if (tray) return
    tray = new Tray(path.join(__dirname, 'tray.png'))
    tray.setToolTip('SpeechToText')
    tray.on('click', showWindow)
    tray.setContextMenu(Menu.buildFromTemplate([
      { label: spanish ? 'Abrir SpeechToText' : 'Open SpeechToText', click: showWindow },
      { type: 'separator' },
      { label: spanish ? 'Salir' : 'Quit', click: () => app.quit() }
    ]))
  }
}

module.exports = { attachTray }

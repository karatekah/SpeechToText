const { app, BrowserWindow } = require('electron')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { setTimeout: delay } = require('node:timers/promises')

// Use a separate profile, no global keys and Chromium's test audio inputs.
const profile = path.resolve('.local', 'desktop-test')
fs.mkdirSync(profile, { recursive: true })
fs.writeFileSync(path.join(profile, 'preferences.json'), '{"shortcut":"","autoInsert":false}')
app.setPath('userData', profile)
app.commandLine.appendSwitch('use-fake-device-for-media-stream')

async function check(window) {
  const run = code => window.webContents.executeJavaScript(code, true)
  async function until(condition) {
    for (let i = 0; i < 100; i++) {
      if (await run(condition)) return
      await delay(100)
    }
    assert.fail('Timed out waiting for ' + condition)
  }

  await until('!openSettings.disabled')
  await run('transcript.value = "Draft"; openSettings.click()')
  await run('recognitionTab.click()')
  await until('models.children.length === 3')
  assert.ok(await run('!recognition.hidden && general.hidden'))
  const choice = await run('models.querySelector("input:enabled")?.value')
  assert.ok(choice, 'Install a model before running the desktop test')
  await run('models.querySelector("input:enabled").click()')
  await run('generalTab.click()')
  await until('microphone.length > 1')
  assert.equal(await run('closeToTray.checked'), false)
  await run('closeToTray.click(); cancelSettings.click(); openSettings.click()')
  assert.equal(await run('closeToTray.checked'), false)
  assert.equal(await run('window.dictation.getSettings().then(p => p.model)'), 'base')
  await run('recognitionTab.click(); models.querySelector("input:enabled").click(); generalTab.click()')
  await until('microphone.length > 1')
  await run('microphone.selectedIndex = 1; closeToTray.click(); saveSettings.click()')
  await until('settings.hidden')
  window.close()
  await delay(200)
  assert.ok(!window.isDestroyed() && !window.isVisible())
  app.emit('second-instance')
  assert.ok(window.isVisible())
  assert.equal(await run('transcript.value'), 'Draft')
  await run('openSettings.click()')
  await until('microphone.selectedIndex === 1 && closeToTray.checked')
  await run('recognitionTab.click()')
  assert.equal(await run('models.querySelector("input:checked").value'), choice)
  assert.ok(await run('models.querySelector("input:checked").closest(".model").querySelector("button").hidden'))
  await run('cancelSettings.click(); record.click()')
  await until('record.classList.contains("recording") && openSettings.disabled')
  window.close()
  const indicator = BrowserWindow.getAllWindows().find(other => other !== window)
  assert.ok(indicator.isVisible() && !window.isVisible())
  await indicator.webContents.executeJavaScript('document.querySelector("button").click()')
  await until('!openSettings.disabled')
  assert.equal(await run('transcript.value'), 'Draft')
  console.log('PASS settings, tray restore, draft retention and background cancellation')
  app.quit()
}

app.on('browser-window-created', (_, window) => {
  window.setFocusable(false)
  window.setSkipTaskbar(true)
  window.setOpacity(0)
  window.webContents.once('did-finish-load', () => {
    if (!window.webContents.getURL().endsWith('/index.html')) return
    check(window).catch(error => {
      console.error(error)
      app.exit(1)
    })
  })
})
setTimeout(() => { console.error('Desktop test timed out'); app.exit(1) }, 30000)
require('../src/main')

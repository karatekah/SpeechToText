const { app, BrowserWindow, clipboard, globalShortcut } = require('electron')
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

// Never inspect the user's real model library or send test text to a running server.
let searches = 0
let edits = 0
let offline = false
const raw = 'eh buenos días'
let toggleAssistant
let task
globalShortcut.register = (key, callback) => {
  assert.equal(key, 'Control+Shift+Enter')
  toggleAssistant = callback
  return true
}
let copied
clipboard.writeText = text => { copied = text }
require('../src/transcriber').transcribe = async () => raw
global.fetch = async (url, init) => {
  if (offline) throw new Error('Ollama offline')
  if (url.endsWith('/show')) return Response.json({ details: { format: 'gguf' }, capabilities: ['completion'] })
  if (url.endsWith('/chat')) {
    const chat = JSON.parse(init.body)
    const input = JSON.parse(chat.messages.at(-1).content)
    if (input.instruction) {
      task = input
      if (input.instruction === 'wait') {
        return new Promise((_, reject) => init.signal.addEventListener('abort', () => reject(init.signal.reason)))
      }
      return Response.json({
        done: true, done_reason: 'stop',
        message: { role: 'assistant', content: JSON.stringify({ text: 'Good morning.' }) }
      })
    }
    assert.deepEqual(JSON.parse(chat.messages.at(-1).content), { text: raw, style: 'Keep names intact.' })
    edits++
    return Response.json({
      done: true, done_reason: 'stop',
      message: { role: 'assistant', content: JSON.stringify({ text: 'Buenos días.' }) }
    })
  }
  assert.equal(url, 'http://127.0.0.1:11434/api/tags')
  searches++
  return Response.json({ models: [{ name: 'editor:latest', details: { format: 'gguf' } }] })
}

async function check(window) {
  const run = code => window.webContents.executeJavaScript(code, true)
  async function until(condition) {
    for (let i = 0; i < 100; i++) {
      if (await run(condition)) return
      await delay(100)
    }
    assert.fail('Timed out waiting for ' + condition)
  }

  async function dictate() {
    await run('record.click()')
    await until('record.classList.contains("recording")')
    await delay(700)
    await run('record.click()')
    await until('!openSettings.disabled')
  }

  await until('!openSettings.disabled')
  assert.equal(window.getTitle(), 'TapBeak')
  assert.ok(await run(`document.querySelector('header img[alt="TapBeak"]').naturalWidth > 0`))
  assert.ok(await run('record.getAttribute("aria-describedby") === "status"'))
  await run('transcript.value = "Draft"; openSettings.click()')
  await run('generalTab.dispatchEvent(new KeyboardEvent("keydown", {key: "ArrowLeft"}))')
  assert.ok(await run('!textSettings.hidden && textModel.disabled && document.activeElement === textTab'))
  assert.equal(searches, 0)
  assert.equal(await run('improveText.checked'), false)
  await run('refreshModels.click()')
  await until('!textModel.disabled && textModel.value === "editor:latest"')
  assert.equal(searches, 1)
  await run('cancelSettings.click(); openSettings.click(); textTab.click()')
  assert.equal(await run('textModel.value'), '')
  await run('refreshModels.click()')
  await until('!textModel.disabled')
  await run('recognitionTab.click()')
  await until('models.children.length === 3')
  assert.ok(await run('!recognition.hidden && general.hidden'))
  assert.equal(await run('language.value'), 'es')
  assert.equal(await run('new Set([...language.options].map(item => item.value)).size'), 100)
  assert.deepEqual(await run('[...language.options].filter(o => o.text.toLowerCase() === o.value).map(o => o.value)'), [])
  const choice = await run('models.querySelector("input:enabled")?.value')
  assert.ok(choice, 'Install a model before running the desktop test')
  await run('models.querySelector("input:enabled").click(); language.value = "it"')
  await run('generalTab.click()')
  await until('microphone.length > 1')
  assert.equal(await run('closeToTray.checked'), false)
  await run('closeToTray.click(); cancelSettings.click(); openSettings.click()')
  assert.equal(await run('closeToTray.checked'), false)
  assert.equal(await run('window.dictation.getSettings().then(p => p.model)'), 'base')
  assert.equal(await run('language.value'), 'es')
  await run('recognitionTab.click(); models.querySelector("input:enabled").click(); language.value = "auto"; generalTab.click()')
  await run('textTab.click(); improveText.click(); instructions.value = "Keep names intact."')
  await until('!textModel.disabled')
  await run('generalTab.click()')
  await until('microphone.length > 1')
  await run('microphone.selectedIndex = 1; closeToTray.click(); saveSettings.click()')
  await until('settings.hidden')
  window.close()
  await delay(200)
  assert.ok(!window.isDestroyed() && !window.isVisible())
  app.emit('second-instance')
  assert.ok(window.isVisible())
  assert.equal(await run('transcript.value'), 'Draft')
  await run('openRecognition.click()')
  assert.equal(await run('textModel.value'), 'editor:latest')
  assert.equal(await run('improveText.checked'), true)
  assert.equal(await run('instructions.value'), 'Keep names intact.')
  await until('microphone.selectedIndex === 1 && closeToTray.checked')
  assert.equal(await run('recognition.hidden'), false)
  assert.equal(await run('language.value'), 'auto')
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
  app.emit('second-instance')
  await dictate()
  assert.equal(edits, 1)
  assert.equal(await run('transcript.value'), 'Draft\nBuenos días.')
  await run('showOriginal.click()')
  assert.equal(await run('originalDialog.open && originalText.value'), raw)
  await run('copyOriginal.click()')
  assert.equal(copied, raw)
  await run('restoreOriginal.click()')
  assert.equal(await run('transcript.value'), 'Draft\n' + raw)
  assert.ok(await run('showOriginal.hidden && !originalDialog.open'))
  await dictate()
  await run('transcript.value = "Manual edit"; transcript.dispatchEvent(new Event("input")); showOriginal.click()')
  assert.ok(await run('originalDialog.open && restoreOriginal.disabled && !copyOriginal.disabled'))
  await run('closeOriginal.click()')
  assert.equal(await run('transcript.value'), 'Manual edit')
  offline = true
  await dictate()
  assert.equal(await run('transcript.value'), 'Manual edit\n' + raw)
  assert.ok(await run('showOriginal.hidden'))
  assert.match(await run('document.querySelector("#status").textContent'), /original/i)
  await run('openSettings.click(); textTab.click(); improveText.click(); saveSettings.click()')
  await until('settings.hidden')
  offline = false
  await dictate()
  assert.equal(edits, 2)
  assert.equal(await run('transcript.value'), 'Manual edit\n' + raw + '\n' + raw)
  await run('openSettings.click(); textTab.click(); assistantKey.click(); saveSettings.click()')
  await until('settings.hidden')
  assert.equal(await run('assistant.getAttribute("aria-keyshortcuts")'), 'Control+Shift+Enter')
  await run('transcript.value = "A hola B"; transcript.setSelectionRange(2,6)')
  toggleAssistant()
  await until('assistantDialog.open && command.disabled && !voice.disabled')
  await delay(650)
  toggleAssistant()
  await until('!command.disabled && command.value.length > 0')
  assert.equal(await run('command.value'), raw)
  assert.equal(await run('assistantDialog.getAttribute("aria-describedby")'), 'assistantStatus')
  await run('generate.click()')
  await until('!proposal.hidden')
  assert.deepEqual(task, { instruction: raw, source: 'hola' })
  assert.equal(await run('transcript.value'), 'A hola B')
  await run('proposal.value = "Hello"; applyProposal.click()')
  assert.equal(await run('transcript.value'), 'A Hello B')
  async function ask(mode, text) {
    await run('assistant.click(); sourceMode.value = ' + JSON.stringify(mode) +
      '; command.value = ' + JSON.stringify(text) + '; command.dispatchEvent(new Event("input")); generate.click()')
  }
  await ask('draft', 'Resume')
  await until('!proposal.hidden')
  assert.equal(task.source, 'A Hello B')
  await run('discard.click()')
  assert.equal(await run('transcript.value'), 'A Hello B')
  await ask('new', 'wait')
  await delay(150)
  await run('discard.click()')
  offline = true
  await ask('new', 'Draft')
  await until('!generate.disabled')
  assert.ok(await run('proposal.hidden && command.value === "Draft"'))
  offline = false
  await run('generate.click()')
  await until('!proposal.hidden')
  assert.equal(task.source, '')
  await run('applyProposal.click()')
  assert.equal(await run('transcript.value'), 'A Hello B\nGood morning.')
  assert.equal(copied, raw)
  console.log('PASS assistant shortcut, selection, edit, discard, offline retry and append')
  console.log('PASS settings, tray, cancellation, local edits, recovery, offline fallback and direct dictation')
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
setTimeout(() => { console.error('Desktop test timed out'); app.exit(1) }, 45000)
require('../src/main')

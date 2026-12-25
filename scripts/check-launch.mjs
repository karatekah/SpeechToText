import fs from 'node:fs'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { setTimeout as delay } from 'node:timers/promises'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

// Use a disposable profile and only Chromium's simulated microphone.
export async function checkLaunch(root, profile) {
  fs.mkdirSync(profile, { recursive: true })
  const prefs = path.join(profile, 'preferences.json')
  fs.writeFileSync(prefs, JSON.stringify({ shortcut: '', autoInsert: false }))
  const sample = process.env.SPEECH_TEST_WAV
  const args = ['--user-data-dir=' + profile, '--remote-debugging-port=0', '--configure',
    '--disable-background-networking', '--use-fake-device-for-media-stream']
  if (sample) args.push('--use-file-for-fake-audio-capture=' + path.resolve(sample) + '%noloop')
  const started = performance.now()
  const child = spawn(path.join(root, 'TapBeak.exe'), args, { cwd: root, windowsHide: true })
  const exited = once(child, 'exit')
  let socket
  try {
    let log = ''
    child.stderr.on('data', chunk => { log = (log + chunk).slice(-8192) })
    const wait = async (read, context, limit = 20000) => {
      const end = Date.now() + limit
      while (Date.now() < end && child.exitCode === null) {
        const result = await read()
        if (result) return result
        await delay(100)
      }
      throw new Error('Timed out: ' + context + ' ' + log.slice(-400))
    }
    const port = await wait(() => log.match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)/)?.[1], 'test port')
    const origin = '127.0.0.1:' + port
    const url = pathToFileURL(path.join(root, 'resources/app/src/index.html')).href
    const target = await wait(async () => {
      const pages = await fetch('http://' + origin + '/json/list', { redirect: 'error' }).then(r => r.json())
      return pages.find(page => page.url === url)
    }, 'packaged window')
    assert.equal(new URL(target.webSocketDebuggerUrl).host, origin)
    socket = new WebSocket(target.webSocketDebuggerUrl)
    await once(socket, 'open')
    let id = 0
    async function run(expression) {
      const request = ++id
      const reply = new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('Renderer timeout')), 5000)
        socket.onmessage = event => {
          const data = JSON.parse(event.data)
          if (data.id !== request) return
          clearTimeout(timer)
          if (data.error || data.result.exceptionDetails) reject(new Error('Renderer check failed'))
          else resolve(data.result.result.value)
        }
      })
      socket.send(JSON.stringify({ id: request, method: 'Runtime.evaluate',
        params: { expression, returnByValue: true, awaitPromise: true, userGesture: true } }))
      return reply
    }
    await wait(() => run('!!document.querySelector("#settings:not([hidden])")'), 'initial settings')
    assert.equal(await run('document.title'), 'TapBeak')
    assert.ok(await run('document.querySelector("header img").naturalWidth > 0'))
    console.log('Settings ready in', Math.round(performance.now() - started), 'ms')
    assert.ok(await run('!improveText.checked && !assistantKey.checked && language.value === "es" && !modifiers.value'))
    await run('saveSettings.click()')
    await wait(() => run('settings.hidden'), 'save')
    assert.ok(await run('window.dictation.prepare().then(r => r.ready)'))
    await run('window.dictation.indicate("idle")')
    for (let i = 0; i < 3; i++) {
      await run('record.click()')
      await wait(() => run('record.classList.contains("recording")'), 'recording')
      await run('document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }))')
      await wait(() => run('!openSettings.disabled && !transcript.value'), 'cancel')
    }
    if (sample) {
      await run('record.click()')
      await wait(() => run('record.classList.contains("recording")'), 'sample')
      await delay(6000)
      const stop = performance.now()
      await run('record.click()')
      await wait(() => run('!openSettings.disabled'), 'transcription', 60000)
      const result = await run('transcript.value')
      assert.ok(result.trim())
      assert.ok(!fs.readFileSync(prefs, 'utf8').includes(result))
      console.log('Transcribed sample in', Math.round(performance.now() - stop), 'ms')
    }
    const engine = path.join(root, 'resources/app/.local/whisper-cli.exe')
    fs.renameSync(engine, engine + '.disabled')
    try {
      await run('record.click()')
      await wait(() => run('document.querySelector("#status").classList.contains("error")'), 'missing engine')
      assert.match(await run('document.querySelector("#status").textContent'), /reinstal(l|a) TapBeak/i)
      console.log('PASS packaged recovery instructions for a missing engine')
    } finally {
      fs.renameSync(engine + '.disabled', engine)
    }
    await run('setTimeout(() => window.close(), 100); true')
    await Promise.race([exited, delay(10000, null, { ref: false })])
    assert.equal(child.exitCode, 0)
    console.log('PASS packaged startup, preferences, offline readiness, cancellation and clean exit')
  } finally {
    socket?.close()
    if (child.exitCode === null) child.kill()
    await exited
  }
}

const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const os = require('node:os')
const { readPreferences, savePreferences, openSettings, selectProfile } = require('../src/preferences')

function profile(t) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'tapbeak-'))
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }))
  return path.join(directory, 'preferences.json')
}

test('automatic insertion is on by default and can stay off across restarts', t => {
  const file = profile(t)
  const initial = readPreferences(file)
  assert.equal(initial.autoInsert, true)
  savePreferences(file, { ...initial, autoInsert: false, transcript: 'Private text' })
  assert.equal(readPreferences(file).autoInsert, false)
  assert.doesNotMatch(fs.readFileSync(file, 'utf8'), /Private text/)
})

test('unreadable or invalid preferences keep dictation local until repaired', t => {
  const file = profile(t)
  for (const invalid of ['{', 'null', '{"autoInsert":"false"}']) {
    fs.writeFileSync(file, invalid)
    assert.equal(readPreferences(file).autoInsert, false)
  }
  savePreferences(file, { autoInsert: true })
  assert.equal(readPreferences(file).autoInsert, true)
})

function keyboard() {
  const active = new Set()
  return {
    active,
    register(key) {
      if (active.has(key)) return false
      active.add(key)
      return true
    },
    unregister(key) { active.delete(key) }
  }
}

test('a new global shortcut replaces the old one and survives restart', t => {
  const file = profile(t)
  const keys = keyboard()
  const settings = openSettings(file, keys, () => {})
  assert.deepEqual([...keys.active], ['Control+Shift+Space'])
  settings.save({ autoInsert: true, shortcut: 'Control+Alt+D' })
  assert.deepEqual([...keys.active], ['Control+Alt+D'])
  const next = keyboard()
  openSettings(file, next, () => {})
  assert.deepEqual([...next.active], ['Control+Alt+D'])
})

test('a conflict or failed save leaves the previous binding and preferences intact', t => {
  const file = profile(t)
  const keys = keyboard()
  const settings = openSettings(file, keys, () => {})
  keys.register('Control+Alt+F8')
  const initial = settings.get()
  assert.equal(settings.save({ shortcut: 'Control+Alt+F8', autoInsert: false }), null)
  assert.deepEqual(settings.get(), initial)
  assert.equal(readPreferences(file).autoInsert, true)
  fs.mkdirSync(file + '.tmp')
  assert.throws(() => settings.save({ shortcut: 'Alt+Shift+9' }))
  assert.deepEqual(settings.get(), initial)
  assert.deepEqual([...keys.active], ['Control+Shift+Space', 'Control+Alt+F8'])
})

test('saving retries an unavailable shortcut and disabling it releases the keys', t => {
  const file = profile(t)
  const keys = keyboard()
  keys.register('Control+Shift+Space')
  const settings = openSettings(file, keys, () => {})
  assert.equal(settings.get().registered, false)
  const changed = settings.save({ ...settings.get(), autoInsert: false })
  assert.equal(changed.autoInsert, false)
  assert.equal(changed.registered, false)
  keys.unregister('Control+Shift+Space')
  assert.equal(settings.save(changed).registered, true)
  settings.save({ ...changed, shortcut: '' })
  assert.equal(keys.active.size, 0)
  assert.equal(readPreferences(file).shortcut, '')
})

test('a microphone choice persists without storing its label', t => {
  const file = profile(t)
  const settings = openSettings(file, keyboard(), () => {})
  assert.equal(settings.get().microphoneId, '')
  settings.save({ ...settings.get(), microphoneId: 'usb-mic', label: 'Private device' })
  assert.equal(readPreferences(file).microphoneId, 'usb-mic')
  assert.doesNotMatch(fs.readFileSync(file, 'utf8'), /Private device/)
})

test('closing exits by default and only an explicit choice enables the tray', t => {
  const file = profile(t)
  const settings = openSettings(file, keyboard(), () => {})
  assert.equal(settings.get().closeToTray, false)
  settings.save({ ...settings.get(), closeToTray: true })
  assert.equal(readPreferences(file).closeToTray, true)
  settings.save({ ...settings.get(), closeToTray: 'false' })
  assert.equal(readPreferences(file).closeToTray, false)
})

test('existing profiles start with Base and only catalog model IDs persist', t => {
  const file = profile(t)
  fs.writeFileSync(file, '{"autoInsert":true,"shortcut":"Control+Alt+D"}')
  const settings = openSettings(file, keyboard(), () => {})
  assert.equal(settings.get().model, 'base')
  for (const model of ['tiny', 'small', 'base']) {
    settings.save({ ...settings.get(), model })
    assert.equal(readPreferences(file).model, model)
    assert.equal(readPreferences(file).shortcut, 'Control+Alt+D')
  }
  for (const model of ['../other', 'base.en', ['small']]) {
    settings.save({ ...settings.get(), model })
    assert.equal(readPreferences(file).model, 'base')
  }
})

test('the spoken language defaults to Spanish and remembers a fixed language or automatic detection', t => {
  const file = profile(t)
  assert.equal(readPreferences(file).language, 'es')
  const settings = openSettings(file, keyboard(), () => {})
  for (const language of ['en', 'it', 'pt', 'ja', 'haw', 'auto']) {
    settings.save({ ...settings.get(), model: 'small', language })
    assert.equal(readPreferences(file).language, language)
    assert.equal(readPreferences(file).model, 'small')
  }
  for (const language of ['en-US', '--translate', ['auto'], 'yue', null]) {
    assert.equal(savePreferences(file, { language }).language, 'es')
  }
})

test('a local text model is optional, independent of Whisper and limited to local names', t => {
  const file = profile(t)
  fs.writeFileSync(file, '{"model":"small","language":"auto","shortcut":""}')
  const settings = openSettings(file, keyboard(), () => {})
  assert.equal(settings.get().textModel, '')
  settings.save({ ...settings.get(), textModel: 'qwen2.5:0.5b' })
  assert.equal(readPreferences(file).model, 'small')
  assert.equal(readPreferences(file).textModel, 'qwen2.5:0.5b')
  for (const textModel of ['other:cloud', 'other:8b-cloud', 'https://remote', '../file', ['qwen'], 'a'.repeat(300)]) {
    assert.equal(savePreferences(file, { textModel }).textModel, '')
  }
})

test('text improvement requires explicit opt-in and a local model, including after restart', t => {
  const file = profile(t)
  assert.equal(readPreferences(file).improveText, false)
  const textModel = 'editor:latest'
  for (const values of [{ improveText: true }, { textModel }, { textModel, improveText: 'true' },
    { textModel: 'large:cloud', improveText: true }]) {
    assert.equal(savePreferences(file, values).improveText, false)
  }
  savePreferences(file, { textModel, improveText: true })
  assert.equal(readPreferences(file).improveText, true)
  savePreferences(file, { ...readPreferences(file), improveText: false })
  assert.equal(readPreferences(file).textModel, textModel)
  assert.equal(readPreferences(file).improveText, false)
})

test('style instructions persist separately from temporary original and corrected phrases', t => {
  const file = profile(t)
  assert.equal(readPreferences(file).instructions, '')
  savePreferences(file, {
    instructions: '  Usa un tono formal.\nConserva las siglas.  ',
    original: 'Private raw text', text: 'Private correction'
  })
  assert.equal(readPreferences(file).instructions, 'Usa un tono formal.\nConserva las siglas.')
  assert.doesNotMatch(fs.readFileSync(file, 'utf8'), /Private/)
  for (const instructions of [false, {}, 'no\0', 'a'.repeat(501)]) {
    assert.equal(savePreferences(file, { instructions }).instructions, '')
  }
})

test('assistant shortcut is opt-in and a conflict leaves dictation unchanged', t => {
  const keys = keyboard()
  const file = profile(t)
  const settings = openSettings(file, keys, () => {}, () => {})
  const combo = 'Control+Shift+Enter'
  assert.equal(settings.get().assistantShortcut, false)
  keys.register(combo)
  assert.deepEqual(settings.save({ ...settings.get(), assistantShortcut: true }), { error: 'assistant' })
  assert.equal(readPreferences(file).assistantShortcut, false)
  keys.unregister(combo)
  settings.save({ ...settings.get(), assistantShortcut: true })
  assert.ok(keys.active.has(combo))
  assert.ok(readPreferences(file).assistantShortcut)
  settings.save({ ...settings.get(), assistantShortcut: false })
  assert.deepEqual([...keys.active], ['Control+Shift+Space'])
})

test('TapBeak reuses an existing SpeechToText profile and its device selection', t => {
  const root = path.dirname(profile(t))
  const legacy = path.join(root, 'SpeechToText')
  const current = path.join(root, 'TapBeak')
  fs.mkdirSync(legacy)
  fs.mkdirSync(current)
  savePreferences(path.join(legacy, 'preferences.json'), {
    shortcut: 'Control+Alt+D', microphoneId: 'usb-mic', autoInsert: false
  })
  const file = path.join(selectProfile(root, current), 'preferences.json')
  const settings = openSettings(file, keyboard(), () => {}).get()
  assert.equal(settings.shortcut, 'Control+Alt+D')
  assert.equal(settings.microphoneId, 'usb-mic')
  assert.equal(settings.autoInsert, false)
})

test('new, configured and isolated TapBeak profiles stay independent', t => {
  const root = path.dirname(profile(t))
  const current = path.join(root, 'TapBeak')
  const previous = path.join(root, 'SpeechToText')
  const isolated = path.join(root, 'qa', 'TapBeak')
  fs.mkdirSync(previous)
  fs.mkdirSync(current)
  assert.equal(selectProfile(root, current), current)
  savePreferences(path.join(previous, 'preferences.json'), { language: 'de' })
  assert.equal(selectProfile(root, isolated), isolated)
  savePreferences(path.join(current, 'preferences.json'), { language: 'en' })
  assert.equal(selectProfile(root, current), current)
})

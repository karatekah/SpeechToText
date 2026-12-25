const fs = require('node:fs')
const path = require('node:path')
const { models, languages } = require('./models')
const { localName } = require('./ollama')

const modifiers = ['Control+Shift', 'Control+Alt', 'Alt+Shift']
const keys = ['Space', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',
  ...Array.from({ length: 11 }, (_, i) => 'F' + (i + 1))]
const shortcuts = new Set(modifiers.flatMap(combo => keys.map(key => combo + '+' + key)))

function preferences(values) {
  const textModel = localName(values?.textModel) ? values.textModel : ''
  return {
    assistantShortcut: values?.assistantShortcut === true,
    autoInsert: values?.autoInsert === true,
    closeToTray: values?.closeToTray === true,
    model: models.some(({ id }) => id === values?.model) ? values.model : 'base',
    language: languages.includes(values?.language) ? values.language : 'es',
    textModel,
    improveText: values?.improveText === true && Boolean(textModel),
    instructions: typeof values?.instructions === 'string' && values.instructions.length <= 500 &&
      !values.instructions.includes('\0') ? values.instructions.trim() : '',
    microphoneId: typeof values?.microphoneId === 'string' && values.microphoneId.length <= 256
      ? values.microphoneId : '',
    shortcut: shortcuts.has(values?.shortcut) || values?.shortcut === '' ? values.shortcut : 'Control+Shift+Space'
  }
}

// Keep the original Chromium profile so microphone IDs remain valid.
function selectProfile(appData, userData) {
  if (userData !== path.join(appData, 'TapBeak') ||
      fs.existsSync(path.join(userData, 'preferences.json'))) return userData
  const previous = path.join(appData, 'SpeechToText')
  return fs.existsSync(path.join(previous, 'preferences.json')) ? previous : userData
}

function readPreferences(file) {
  try {
    return preferences(JSON.parse(fs.readFileSync(file, 'utf8')))
  } catch (error) {
    // Only a fresh profile should enable external typing by default.
    return preferences({ autoInsert: error.code === 'ENOENT' })
  }
}

function savePreferences(file, values) {
  const next = preferences(values)
  const temporary = file + '.tmp'
  fs.writeFileSync(temporary, JSON.stringify(next, null, 2) + '\n')
  fs.renameSync(temporary, file)
  return next
}

function openSettings(file, keyboard, toggle, assist) {
  const combo = 'Control+Shift+Enter'
  let current = readPreferences(file)
  let registered = Boolean(current.shortcut && keyboard.register(current.shortcut, toggle))

  let assistantRegistered = current.assistantShortcut && keyboard.register(combo, assist)

  function get() {
    return { ...current, registered, assistantRegistered }
  }

  function save(values) {
    const next = preferences(values)
    const changed = next.shortcut !== current.shortcut
    // Keep the working binding until both Windows and the profile accept the change.
    const acquired = Boolean((changed || !registered) && next.shortcut && keyboard.register(next.shortcut, toggle))
    if (changed && next.shortcut && !acquired) return null
    const enable = next.assistantShortcut && !assistantRegistered
    if (enable && !keyboard.register(combo, assist)) {
      if (acquired) keyboard.unregister(next.shortcut)
      return { error: 'assistant' }
    }
    try {
      savePreferences(file, next)
    } catch (error) {
      if (acquired) keyboard.unregister(next.shortcut)
      if (enable) keyboard.unregister(combo)
      throw error
    }
    if (assistantRegistered && !next.assistantShortcut) keyboard.unregister(combo)
    assistantRegistered = next.assistantShortcut
    if (changed && registered) keyboard.unregister(current.shortcut)
    registered = acquired || (!changed && registered)
    current = next
    return get()
  }

  return { get, save }
}

module.exports = { selectProfile, readPreferences, savePreferences, openSettings, modifiers, keys }

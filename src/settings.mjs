import { createRecognition } from './recognition.mjs'
import { createTextSettings } from './text-settings.mjs'

export function createSettings(label, onShortcut) {
  const editor = document.querySelector('#editor')
  const panel = document.querySelector('#settings')
  const open = document.querySelector('#openSettings')
  const quick = document.querySelector('#openRecognition')
  const cancel = document.querySelector('#cancelSettings')
  const save = document.querySelector('#saveSettings')
  const error = document.querySelector('#settingsError')
  const autoInsert = document.querySelector('#autoInsert')
  const closeToTray = document.querySelector('#closeToTray')
  const modifiers = document.querySelector('#modifiers')
  const key = document.querySelector('#key')
  const reset = document.querySelector('#resetShortcut')
  const microphone = document.querySelector('#microphone')
  const assistantKey = document.querySelector('#assistantKey')
  document.querySelector('#assistantKeyLabel').textContent = label('Assistant · Ctrl + Shift + Enter', 'Asistente · Ctrl + Mayús + Intro')
  const recognition = createRecognition(label)
  const textSettings = createTextSettings(label)
  const tabs = [...panel.querySelectorAll('[role="tab"]')]
  const names = { Control: 'Ctrl', Shift: label('Shift', 'Mayús'), Space: label('Space', 'Espacio') }
  const keyNames = shortcut => shortcut.split('+').map(part => names[part] || part)
  let preferences
  let busy = false
  let opener

  const title = label('Settings', 'Ajustes')
  open.title = title
  open.setAttribute('aria-label', title)
  open.querySelector('span').textContent = title
  quick.title = label('Choose model and language', 'Elegir modelo e idioma')
  document.querySelector('#settingsTitle').textContent = title
  document.querySelector('#recognitionTab').textContent = label('Recognition', 'Reconocimiento')
  document.querySelector('#shortcutLabel').textContent = label('Dictation shortcut', 'Atajo de dictado')
  key.setAttribute('aria-label', label('Shortcut key', 'Tecla del atajo'))
  reset.title = label('Restore default shortcut', 'Restablecer atajo predeterminado')
  reset.setAttribute('aria-label', reset.title)
  document.querySelector('#microphoneLabel').textContent = label('Microphone', 'Micrófono')
  document.querySelector('#autoInsertTitle').textContent = label('Automatic insertion', 'Escritura automática')
  document.querySelector('#autoInsertHelp').textContent = label(
    'The shortcut writes in the active field.',
    'El atajo escribe en el campo activo.')
  document.querySelector('#trayTitle').textContent = label('Close to system tray', 'Seguir en segundo plano')
  document.querySelector('#trayHelp').textContent = label(
    'Keep the app running when closed.',
    'Al cerrar, la app va a la bandeja.')
  cancel.textContent = label('Cancel', 'Cancelar')
  save.textContent = label('Save', 'Guardar')

  function showTab(selected) {
    for (const tab of tabs) {
      const active = tab === selected
      tab.setAttribute('aria-selected', String(active))
      tab.tabIndex = active ? 0 : -1
      document.getElementById(tab.getAttribute('aria-controls')).hidden = !active
    }
    if (selected.id === 'recognitionTab') recognition.refresh()
    panel.scrollTop = 0
  }
  for (const tab of tabs) {
    tab.addEventListener('click', () => showTab(tab))
    tab.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
      event.preventDefault()
      const offset = event.key === 'ArrowLeft' ? -1 : 1
      const next = event.key === 'Home' ? tabs[0] : event.key === 'End' ? tabs.at(-1)
        : tabs[(tabs.indexOf(tab) + offset + tabs.length) % tabs.length]
      showTab(next)
      next.focus()
    })
  }

  function selectShortcut(value) {
    error.textContent = ''
    const parts = value.split('+')
    key.value = parts.pop() || 'Space'
    modifiers.value = parts.join('+')
    key.disabled = !modifiers.value
  }
  modifiers.addEventListener('change', () => { key.disabled = !modifiers.value })
  reset.addEventListener('click', () => selectShortcut('Control+Shift+Space'))
  panel.addEventListener('change', () => { error.textContent = '' })

  function showInputs(devices, selected) {
    microphone.replaceChildren(new Option(label('Windows default', 'Predeterminado de Windows'), ''))
    for (const { kind, deviceId, label: name } of devices) {
      if (kind !== 'audioinput' || !deviceId || ['default', 'communications'].includes(deviceId)) continue
      const fallback = label('Microphone ', 'Micrófono ') + microphone.length
      microphone.add(new Option(name || fallback, deviceId))
    }
    microphone.value = selected
    if (microphone.selectedIndex === -1) {
      microphone.add(new Option(label('Unavailable microphone', 'Micrófono no disponible'), selected))
      microphone.value = selected
    }
  }

  async function refreshInputs() {
    if (panel.hidden) return
    const devices = await navigator.mediaDevices.enumerateDevices().catch(() => [])
    if (!panel.hidden) showInputs(devices, microphone.value)
  }
  navigator.mediaDevices.addEventListener('devicechange', refreshInputs)

  function close() {
    panel.hidden = true
    editor.hidden = open.hidden = false
    opener.focus()
  }

  function showSettings(event) {
    opener = event.currentTarget
    assistantKey.checked = preferences.assistantShortcut
    recognition.reset(preferences)
    textSettings.reset(preferences)
    selectShortcut(preferences.shortcut)
    autoInsert.checked = preferences.autoInsert
    closeToTray.checked = preferences.closeToTray
    editor.hidden = open.hidden = true
    panel.hidden = false
    showTab(opener === quick ? tabs[1] : tabs[0])
    showInputs([], preferences.microphoneId)
    refreshInputs()
    if (opener === quick) tabs[1].focus()
    else modifiers.focus()
  }
  open.addEventListener('click', showSettings)
  quick.addEventListener('click', showSettings)
  cancel.addEventListener('click', close)
  document.addEventListener('keydown', event => {
    if (!panel.hidden && event.key === 'Escape' && !event.isComposing) close()
  })
  save.addEventListener('click', async () => {
    if (textSettings.enabled && !textSettings.model) {
      showTab(tabs[2])
      error.textContent = label('Choose a model or turn off Improve text.',
        'Elige un modelo o desactiva Mejorar texto.')
      error.scrollIntoView({ block: 'nearest' })
      return
    }
    save.disabled = true
    try {
      const shortcut = modifiers.value ? modifiers.value + '+' + key.value : ''
      const saved = await window.dictation.saveSettings({
        shortcut,
        assistantShortcut: assistantKey.checked,
        model: recognition.model,
        language: recognition.language,
        textModel: textSettings.model,
        improveText: textSettings.enabled,
        instructions: textSettings.instructions,
        autoInsert: autoInsert.checked,
        microphoneId: microphone.value,
        closeToTray: closeToTray.checked
      })
      if (saved?.error === 'assistant') {
        showTab(tabs[2])
        error.textContent = label('Assistant shortcut unavailable.', 'Atajo del asistente no disponible.')
        return
      }
      if (saved?.error === 'model') {
        showTab(tabs[1])
        error.textContent = label('Download the model or choose an installed one.',
          'Descarga el modelo o elige uno instalado.')
        return
      }
      if (!saved) {
        showTab(tabs[0])
        error.textContent = label('Shortcut unavailable. Choose another combination.',
          'Atajo no disponible. Elige otra combinación.')
        return
      }
      apply(saved)
      close()
    } catch {
      error.textContent = label('Could not save settings. Try again.', 'No se pudieron guardar los ajustes. Inténtalo de nuevo.')
    } finally {
      save.disabled = false
      if (error.textContent) error.scrollIntoView({ block: 'nearest' })
    }
  })

  function apply(values) {
    preferences = values
    quick.querySelector('span').textContent = recognition.summary(values)
    document.querySelector('#transcript').lang = values.language === 'auto' ? '' : values.language
    onShortcut(values, keyNames(values.shortcut))
  }

  window.dictation.getSettings().then(values => {
    for (const combo of values.modifiers) modifiers.add(new Option(keyNames(combo).join(' + '), combo))
    modifiers.add(new Option(label('Disabled', 'Sin atajo'), ''))
    for (const code of values.keys) key.add(new Option(names[code] || code, code))
    recognition.setLanguages(values.languages)
    apply(values)
    quick.disabled = open.disabled = busy
    if (values.configure) open.click()
  })
  return {
    setBusy(value) {
      busy = value
      quick.disabled = open.disabled = busy || !preferences
      if (busy && !panel.hidden) close()
    }
  }
}

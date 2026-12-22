export function createSettings(label) {
  const editor = document.querySelector('#editor')
  const panel = document.querySelector('#settings')
  const open = document.querySelector('#openSettings')
  const cancel = document.querySelector('#cancelSettings')
  const save = document.querySelector('#saveSettings')
  const error = document.querySelector('#settingsError')
  const autoInsert = document.querySelector('#autoInsert')
  let preferences
  let busy = false

  const title = label('Settings', 'Ajustes')
  open.title = title
  open.setAttribute('aria-label', title)
  open.querySelector('span').textContent = title
  document.querySelector('#settingsTitle').textContent = title
  document.querySelector('#autoInsertTitle').textContent = label('Automatic insertion', 'Escritura automática')
  document.querySelector('#autoInsertHelp').textContent = label(
    'Insert dictation in the active field when using the shortcut.',
    'Insertar el dictado en el campo activo al usar el atajo.')
  cancel.textContent = label('Cancel', 'Cancelar')
  save.textContent = label('Save', 'Guardar')

  function close() {
    panel.hidden = true
    editor.hidden = open.hidden = false
    open.focus()
  }

  open.addEventListener('click', () => {
    autoInsert.checked = preferences.autoInsert
    error.textContent = ''
    editor.hidden = open.hidden = true
    panel.hidden = false
    autoInsert.focus()
  })
  cancel.addEventListener('click', close)
  panel.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !event.isComposing) close()
  })
  save.addEventListener('click', async () => {
    save.disabled = true
    try {
      preferences = await window.dictation.saveSettings({ autoInsert: autoInsert.checked })
      close()
    } catch {
      error.textContent = label('Could not save settings. Try again.', 'No se pudieron guardar los ajustes. Inténtalo de nuevo.')
    } finally {
      save.disabled = false
    }
  })

  window.dictation.getSettings().then(values => {
    preferences = values
    open.disabled = busy
  })
  return {
    setBusy(value) {
      busy = value
      open.disabled = busy || !preferences
      if (busy && !panel.hidden) close()
    }
  }
}

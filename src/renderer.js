import { createRecording } from './recording.mjs'

const spanish = navigator.language.startsWith('es')
const label = (english, spanishText) => spanish ? spanishText : english
document.documentElement.lang = spanish ? 'es' : 'en'

const record = document.querySelector('#record')
const caption = record.querySelector('span')
const statusLine = document.querySelector('#status')
const shortcutHint = document.querySelector('#shortcut')
const transcript = document.querySelector('#transcript')
const copy = document.querySelector('#copy')
const copyLabel = copy.querySelector('span')
const messages = {
  idle: label('Ready to record', 'Listo para grabar'),
  starting: label('Opening microphone…', 'Abriendo micrófono…'),
  recording: label('Recording…', 'Grabando…'),
  cancelled: label('Recording cancelled', 'Grabación cancelada'),
  transcribing: label('Transcribing…', 'Transcribiendo…'),
  empty: label('No speech detected. Try again.', 'No se detectó voz. Vuelve a intentarlo.'),
  setup: label('Missing engine or model. Run “npm run setup”.',
    'Falta el motor o el modelo. Ejecuta «npm run setup».'),
  microphone: label('Check your microphone and its permissions.',
    'Revisa el micrófono y sus permisos.'),
  engine: label('Transcription failed. Repair the engine with “npm run setup”.',
    'Falló la transcripción. Repara el motor con «npm run setup».')
}
let copyTimer

transcript.setAttribute('aria-label', label('Transcript', 'Transcripción'))
transcript.placeholder = label('Your transcript will appear here…', 'Tu transcripción aparecerá aquí…')
document.querySelector('#privacy').textContent = label('Processed locally', 'Procesado en tu equipo')

function updateCopy() {
  clearTimeout(copyTimer)
  copy.disabled = !transcript.value.trim()
  copyLabel.textContent = label('Copy', 'Copiar')
}

transcript.addEventListener('input', updateCopy)
copy.addEventListener('click', async () => {
  clearTimeout(copyTimer)
  try {
    await window.dictation.copy(transcript.value)
    copyLabel.textContent = label('Copied', 'Copiado')
  } catch {
    copyLabel.textContent = label('Copy failed', 'Error al copiar')
  }
  copyTimer = setTimeout(updateCopy, 1800)
})

function render(phase, { text, error, cancelled } = {}) {
  const active = phase === 'recording'
  record.disabled = phase !== 'idle' && !active
  record.classList.toggle('recording', active)
  caption.textContent = active ? label('Stop', 'Detener') : label('Record', 'Grabar')
  statusLine.classList.toggle('error', Boolean(error))
  statusLine.textContent = cancelled ? messages.cancelled : messages[error || phase]
  shortcutHint.hidden = !shortcutHint.childElementCount || record.disabled || Boolean(error)
  window.dictation.indicate(error ? 'error' : phase, statusLine.textContent)

  if (text) {
    const separator = transcript.value && !transcript.value.endsWith('\n') ? '\n' : ''
    transcript.value += separator + text
    transcript.scrollTop = transcript.scrollHeight
    updateCopy()
  }
}

const recording = createRecording(window.dictation, render)
record.addEventListener('click', recording.toggle)
window.dictation.onToggle(recording.toggle)
window.dictation.onCancel(recording.cancel)
window.dictation.onShortcut(({ shortcut, registered }) => {
  const names = { Control: 'Ctrl', Shift: label('Shift', 'Mayús'), Space: label('Space', 'Espacio') }
  const keys = shortcut.split('+').map(key => names[key] || key)
  if (!registered) {
    messages.idle = keys.join(' + ') + label(' unavailable. Use Record.', ' no disponible. Usa Grabar.')
    statusLine.textContent = messages.idle
    return
  }
  record.setAttribute('aria-keyshortcuts', shortcut)
  for (const key of keys) {
    const kbd = document.createElement('kbd')
    kbd.textContent = key
    if (shortcutHint.childElementCount) shortcutHint.append(' + ')
    shortcutHint.append(kbd)
  }
  shortcutHint.hidden = false
})
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !event.isComposing) recording.cancel()
})
updateCopy()
render('idle')

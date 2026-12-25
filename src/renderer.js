import { createRecording } from './recording.mjs'
import { createAssistant } from './assistant.mjs'
import { createSettings } from './settings.mjs'
import { createOriginal } from './original.mjs'

const spanish = navigator.language.startsWith('es')
const label = (english, spanishText) => spanish ? spanishText : english
document.documentElement.lang = spanish ? 'es' : 'en'

const record = document.querySelector('#record')
const caption = record.querySelector('span')
const statusLine = document.querySelector('#status')
const shortcutHint = document.querySelector('#shortcut')
const transcript = document.querySelector('#transcript')
const copy = document.querySelector('#copy')
const copyLatest = document.querySelector('#copyLatest')
const copyLabel = copy.querySelector('span')
const readyMessage = label('Ready to record', 'Listo para grabar')
const messages = {
  idle: readyMessage,
  starting: label('Opening microphone…', 'Abriendo micrófono…'),
  recording: label('Recording…', 'Grabando…'),
  cancelled: label('Recording cancelled', 'Grabación cancelada'),
  transcribing: label('Transcribing…', 'Transcribiendo…'),
  improving: label('Improving text…', 'Mejorando texto…'),
  improved: label('Text improved', 'Texto mejorado'),
  fallback: label('Could not improve text. Original kept.', 'Sin mejora. Se conservó el original.'),
  sentOriginal: label('Original sent without edits', 'Original enviado sin mejorar'),
  manualOriginal: label('Original ready. Insertion unconfirmed.', 'Original listo. Inserción sin confirmar.'),
  sent: label('Dictation sent', 'Dictado enviado'),
  manual: label('Insertion not confirmed', 'Inserción sin confirmar'),
  empty: label('No speech detected. Try again.', 'No se detectó voz. Vuelve a intentarlo.'),
  setup: label('Missing engine. Run “npm run setup”.', 'Falta el motor. Ejecuta «npm run setup».'),
  model: label('Download the model in Settings → Recognition.',
    'Descarga el modelo en Ajustes → Reconocimiento.'),
  microphone: label('Check your microphone and its permissions.',
    'Revisa el micrófono y sus permisos.'),
  missingInput: label('Microphone unavailable. Choose another in Settings.',
    'Micrófono no disponible. Elige otro en Ajustes.'),
  engine: label('Transcription failed. Repair the engine with “npm run setup”.',
    'Falló la transcripción. Repara el motor con «npm run setup».')
}
let returnToRecord = false
let copyTimer
let latest = ''
const settings = createSettings(label, updateShortcut)
const recovery = createOriginal(label, transcript, copyText)

transcript.setAttribute('aria-label', label('Transcript', 'Transcripción'))
transcript.placeholder = label('Your transcript will appear here…', 'Tu transcripción aparecerá aquí…')
document.querySelector('#privacy').textContent = label('Processed locally', 'Procesado en tu equipo')

function updateCopy() {
  clearTimeout(copyTimer)
  copy.disabled = !transcript.value.trim()
  copyLabel.textContent = label('Copy', 'Copiar')
  copyLatest.textContent = label('Copy latest dictation', 'Copiar último dictado')
}

transcript.addEventListener('input', () => {
  latest = ''
  if (!record.disabled && !record.classList.contains('recording')) {
    copyLatest.hidden = true
    statusLine.classList.remove('error')
    statusLine.textContent = messages.idle
    shortcutHint.hidden = !shortcutHint.childElementCount || recovery.available
  }
  updateCopy()
})

async function copyText(text, buttonLabel, reset = updateCopy) {
  updateCopy()
  try {
    await window.dictation.copy(text)
    buttonLabel.textContent = label('Copied', 'Copiado')
  } catch {
    buttonLabel.textContent = label('Copy failed', 'Error al copiar')
  }
  copyTimer = setTimeout(reset, 1800)
}
copy.addEventListener('click', () => copyText(transcript.value, copyLabel))
copyLatest.addEventListener('click', () => copyText(latest, copyLatest))

function render(phase, { text, error, cancelled, delivery, original, fallback } = {}) {
  settings.setBusy(phase !== 'idle')
  document.querySelector('#assistant').disabled = phase !== 'idle'
  const active = phase === 'recording'
  if (document.activeElement === record) returnToRecord = true
  document.querySelector('#editor').setAttribute('aria-busy', String(phase === 'transcribing' || phase === 'improving'))
  record.disabled = phase !== 'idle' && !active
  record.classList.toggle('recording', active)
  if (!record.disabled && returnToRecord) {
    if (document.activeElement === document.body) record.focus({ preventScroll: true })
    returnToRecord = false
  }
  caption.textContent = active ? label('Stop', 'Detener') : label('Record', 'Grabar')
  const manual = delivery === 'manual'
  const warning = Boolean(error || manual || fallback)
  const result = fallback ? (delivery ? delivery + 'Original' : 'fallback')
    : delivery || (original ? 'improved' : phase)
  statusLine.classList.toggle('error', warning)
  statusLine.textContent = cancelled ? messages.cancelled : messages[error || result]
  const notice = manual ? label('Open SpeechToText to copy the dictation.',
    'Abre SpeechToText para copiar el dictado.') : statusLine.textContent
  window.dictation.indicate(warning ? 'error' : phase, notice)

  if (text) {
    latest = delivery ? text : ''
    const separator = transcript.value && !transcript.value.endsWith('\n') ? '\n' : ''
    transcript.value += separator + text
    recovery.remember(original, text)
    transcript.scrollTop = transcript.scrollHeight
    updateCopy()
  }
  recovery.setBusy(phase !== 'idle')
  copyLatest.hidden = !latest || phase !== 'idle' || Boolean(error)
  shortcutHint.hidden = !shortcutHint.childElementCount || !copyLatest.hidden || record.disabled || warning || recovery.available
}

const assistant = createAssistant(label, transcript, messages)
const recording = createRecording(window.dictation, render)
record.addEventListener('click', recording.toggle)
window.dictation.onToggle(() => {
  if (!assistant.open) recording.toggle()
  else window.dictation.indicate('idle')
})
window.dictation.onCancel(recording.cancel)

function updateShortcut(values, keys) {
  const { shortcut, registered } = values
  assistant.configure(values)
  if (values.packaged) {
    messages.setup = label('Missing engine. Reinstall SpeechToText.', 'Falta el motor. Reinstala SpeechToText.')
    messages.engine = label('Transcription failed. Try again or reinstall SpeechToText.',
      'Falló la transcripción. Reintenta o reinstala SpeechToText.')
  }
  messages.idle = shortcut && !registered
    ? keys.join(' + ') + label(' unavailable. Use Record.', ' no disponible. Usa Grabar.')
    : readyMessage
  // A settings change can resolve an input error, but must preserve manual recovery.
  if (copyLatest.hidden && !record.disabled && !record.classList.contains('recording')) {
    statusLine.textContent = messages.idle
    statusLine.classList.remove('error')
  }
  shortcutHint.replaceChildren()
  shortcutHint.hidden = !registered || !copyLatest.hidden || recovery.available || statusLine.classList.contains('error')
  record.removeAttribute('aria-keyshortcuts')
  if (!registered) return
  record.setAttribute('aria-keyshortcuts', shortcut)
  for (const key of keys) {
    const kbd = document.createElement('kbd')
    kbd.textContent = key
    if (shortcutHint.childElementCount) shortcutHint.append(' + ')
    shortcutHint.append(kbd)
  }
}

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !event.isComposing) recording.cancel()
})
updateCopy()
render('idle')

const spanish = navigator.language.startsWith('es')
const label = (english, spanishText) => spanish ? spanishText : english
document.documentElement.lang = spanish ? 'es' : 'en'

const record = document.querySelector('#record')
const caption = record.querySelector('span')
const statusLine = document.querySelector('#status')
const transcript = document.querySelector('#transcript')
const copy = document.querySelector('#copy')
const copyLabel = copy.querySelector('span')
const ready = label('Ready to record', 'Listo para grabar')
const noAudio = label('No speech detected. Try again.', 'No se detectó voz. Vuelve a intentarlo.')
const setup = label('Missing engine or model. Run “npm run setup”.',
  'Falta el motor o el modelo. Ejecuta «npm run setup».')
let recorder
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

function reset(message, error = false) {
  recorder = null
  record.disabled = false
  record.classList.remove('recording')
  caption.textContent = label('Record', 'Grabar')
  statusLine.classList.toggle('error', error)
  statusLine.textContent = message
}

async function finish(blob) {
  record.disabled = true
  record.classList.remove('recording')
  caption.textContent = label('Record', 'Grabar')
  statusLine.textContent = label('Transcribing…', 'Transcribiendo…')
  let audio
  try {
    const context = new OfflineAudioContext(1, 1, 16000)
    audio = await context.decodeAudioData(await blob.arrayBuffer())
  } catch {
    return reset(noAudio, true)
  }

  try {
    const text = await window.dictation.transcribe(audio.getChannelData(0))
    if (!text) return reset(noAudio, true)
    const separator = transcript.value && !transcript.value.endsWith('\n') ? '\n' : ''
    transcript.value += separator + text
    transcript.scrollTop = transcript.scrollHeight
    updateCopy()
    reset(ready)
  } catch {
    reset(label('Transcription failed. Repair the engine with “npm run setup”.',
      'Falló la transcripción. Repara el motor con «npm run setup».'), true)
  }
}

record.addEventListener('click', async () => {
  record.disabled = true
  if (recorder) {
    if (recorder.state !== 'inactive') recorder.stop()
    return
  }

  const available = await window.dictation.isReady().catch(() => false)
  if (!available) return reset(setup, true)

  let stream
  function release() {
    stream?.getTracks().forEach(track => track.stop())
  }

  function failed() {
    release()
    reset(label('Check your microphone and its permissions.',
      'Revisa el micrófono y sus permisos.'), true)
  }

  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1 } })
    recorder = new MediaRecorder(stream, { mimeType: 'audio/webm;codecs=pcm' })
    recorder.onerror = failed
    recorder.ondataavailable = event => {
      release()
      if (event.target === recorder) finish(event.data)
    }
    recorder.start()
    record.disabled = false
    record.classList.add('recording')
    caption.textContent = label('Stop', 'Detener')
    statusLine.classList.remove('error')
    statusLine.textContent = label('Recording…', 'Grabando…')
  } catch {
    failed()
  }
})

updateCopy()
reset(ready)

const spanish = navigator.language.startsWith('es')
const label = (english, spanishText) => spanish ? spanishText : english
document.documentElement.lang = spanish ? 'es' : 'en'

const record = document.querySelector('#record')
const caption = record.querySelector('span')
const statusLine = document.querySelector('#status')
let recorder

function reset(message, error = false) {
  recorder = null
  record.disabled = false
  record.classList.remove('recording')
  caption.textContent = label('Record', 'Grabar')
  statusLine.classList.toggle('error', error)
  statusLine.textContent = message
}

async function finish(blob) {
  try {
    const context = new OfflineAudioContext(1, 1, 16000)
    const audio = await context.decodeAudioData(await blob.arrayBuffer())
    reset(label('Recorded', 'Audio capturado') + ' · ' + audio.duration.toFixed(1) + ' s')
  } catch {
    reset(label('No audio. Try again.', 'No se captó audio. Vuelve a intentarlo.'), true)
  }
}

record.addEventListener('click', async () => {
  record.disabled = true
  if (recorder) {
    recorder.stop()
    return
  }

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
    recorder = new MediaRecorder(stream)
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

reset(label('Ready to record', 'Listo para grabar'))

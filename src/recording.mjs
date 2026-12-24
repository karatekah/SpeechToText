export function createRecording(engine, onChange) {
  let phase = 'idle'
  let recorder

  function change(next, result = {}) {
    phase = next
    onChange(next, result)
  }

  engine.onImproving?.(() => {
    if (phase === 'transcribing') change('improving')
  })

  function release() {
    if (!recorder) return
    recorder.ondataavailable = null
    recorder.onerror = null
    if (recorder.state !== 'inactive') recorder.stop()
    for (const track of recorder.stream.getTracks()) {
      track.onended = null
      track.stop()
    }
    recorder = undefined
  }

  function failed() {
    release()
    change('idle', { error: 'microphone' })
  }

  async function finish(blob) {
    release()
    let audio
    try {
      const context = new OfflineAudioContext(1, 1, 16000)
      audio = await context.decodeAudioData(await blob.arrayBuffer())
    } catch {
      return change('idle', { error: 'empty' })
    }

    try {
      const result = await engine.transcribe(audio.getChannelData(0))
      change('idle', result.text ? result : { error: 'empty' })
    } catch {
      change('idle', { error: 'engine' })
    }
  }

  async function start() {
    change('starting')
    const { ready, microphoneId, error } = await engine.prepare().catch(() => ({ ready: false }))
    if (!ready) return change('idle', { error: error || 'setup' })

    let stream
    try {
      const audio = { channelCount: 1 }
      if (microphoneId) audio.deviceId = { exact: microphoneId }
      stream = await navigator.mediaDevices.getUserMedia({ audio })
      recorder = new MediaRecorder(stream, { mimeType: 'audio/webm;codecs=pcm' })
      recorder.onerror = failed
      recorder.ondataavailable = event => finish(event.data)
      for (const track of stream.getTracks()) track.onended = failed
      recorder.start()
    } catch (error) {
      if (!recorder) stream?.getTracks().forEach(track => track.stop())
      if (microphoneId && ['NotFoundError', 'OverconstrainedError'].includes(error.name)) {
        return change('idle', { error: 'missingInput' })
      }
      return failed()
    }
    change('recording')
  }

  function toggle() {
    if (phase === 'idle') return start()
    if (phase !== 'recording') return
    change('transcribing')
    if (recorder.state !== 'inactive') recorder.stop()
  }

  function cancel() {
    if (phase !== 'recording') return
    release()
    change('idle', { cancelled: true })
  }

  return { toggle, cancel }
}

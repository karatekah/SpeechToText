import assert from 'node:assert/strict'
import test from 'node:test'
import { createRecording } from '../src/recording.mjs'

// Stand in for the microphone and browser codec. Node runs this file in its own process.
const samples = new Float32Array([0.25, -0.5])
function microphone() {
  const track = { readyState: 'live', stop() { this.readyState = 'ended' } }
  navigator.mediaDevices = { getUserMedia: async () => ({ getTracks: () => [track] }) }
  globalThis.MediaRecorder = class {
    constructor(stream) { this.stream = stream }
    start() { this.state = 'recording' }
    stop() {
      this.state = 'inactive'
      queueMicrotask(() => this.ondataavailable?.({ data: new Blob(['audio']) }))
    }
  }
  globalThis.OfflineAudioContext = class {
    async decodeAudioData() { return { getChannelData: () => samples } }
  }
  return track
}

test('a toggle during startup or transcription cannot start another recording', async () => {
  const track = microphone()
  const pending = Promise.withResolvers()
  const done = Promise.withResolvers()
  const events = []
  const engine = {
    prepare: async () => ({ ready: true }),
    transcribe: async audio => {
      assert.deepEqual(audio, samples)
      return pending.promise
    }
  }
  const recording = createRecording(engine, (phase, result) => {
    events.push(phase)
    if (phase === 'idle') done.resolve(result)
  })
  const opening = recording.toggle()
  recording.toggle()
  await opening
  recording.toggle()
  recording.toggle()
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(track.readyState, 'ended')
  assert.deepEqual(events, ['starting', 'recording', 'transcribing'])
  pending.resolve({ text: 'Buenos días.' })
  assert.deepEqual(await done.promise, { text: 'Buenos días.' })
})

test('a missing model directs the user to settings without opening the microphone', async () => {
  const events = []
  const recording = createRecording({
    prepare: async () => ({ ready: false, error: 'model' })
  }, (phase, { error }) => events.push(error || phase))
  await recording.toggle()
  assert.deepEqual(events, ['starting', 'model'])
})

test('a missing engine or a disconnected microphone leaves the controls ready for retry', async () => {
  const track = microphone()
  let ready = false
  const events = []
  const recording = createRecording({ prepare: async () => ({ ready }) }, (phase, { error }) => {
    events.push(error || phase)
  })
  await recording.toggle()
  assert.equal(events.at(-1), 'setup')
  ready = true
  await recording.toggle()
  assert.equal(events.at(-1), 'recording')
  track.onended()
  assert.equal(events.at(-1), 'microphone')
  assert.equal(track.readyState, 'ended')
})

test('cancel discards the audio and releases the microphone before the next take', async () => {
  const track = microphone()
  let transcribed = false
  const engine = {
    prepare: async () => ({ ready: true }),
    transcribe: async () => { transcribed = true }
  }
  const updates = []
  const recording = createRecording(engine, (phase, result) => updates.push({ phase, result }))
  await recording.toggle()
  recording.cancel()
  assert.equal(track.readyState, 'ended')
  assert.deepEqual(updates.at(-1), { phase: 'idle', result: { cancelled: true } })
  microphone()
  await recording.toggle()
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(updates.at(-1).phase, 'recording')
  assert.equal(transcribed, false)
  recording.cancel()
})

test('a blocked insertion keeps the latest dictation available for manual copy', async () => {
  microphone()
  const done = Promise.withResolvers()
  const result = { text: '¿Cómo estás?', delivery: 'manual' }
  const recording = createRecording({
    prepare: async () => ({ ready: true }),
    transcribe: async () => result
  }, (phase, value) => {
    if (phase === 'idle') done.resolve(value)
  })
  await recording.toggle()
  recording.toggle()
  assert.deepEqual(await done.promise, result)
})

test('text editing is part of the same take and cannot start a second recording', async () => {
  const track = microphone()
  const done = Promise.withResolvers()
  const phases = []
  let improving
  const recording = createRecording({
    prepare: async () => ({ ready: true }),
    onImproving(callback) { improving = callback },
    transcribe: async () => {
      improving()
      recording.toggle()
      return { text: 'Hola.', original: 'eh hola' }
    }
  }, (phase, result) => {
    phases.push(phase)
    if (phase === 'idle') done.resolve(result)
  })
  await recording.toggle()
  recording.toggle()
  assert.deepEqual(await done.promise, { text: 'Hola.', original: 'eh hola' })
  improving()
  assert.equal(track.readyState, 'ended')
  assert.deepEqual(phases, ['starting', 'recording', 'transcribing', 'improving', 'idle'])
})

test('each take opens only the selected microphone and can return to the system default', async () => {
  const track = microphone()
  const requests = []
  const open = navigator.mediaDevices.getUserMedia
  navigator.mediaDevices.getUserMedia = options => {
    requests.push(options.audio)
    return open(options)
  }
  let microphoneId = 'usb-mic'
  const recording = createRecording({
    prepare: async () => ({ ready: true, microphoneId })
  }, () => {})
  await recording.toggle()
  recording.cancel()
  assert.equal(track.readyState, 'ended')
  microphoneId = ''
  await recording.toggle()
  recording.cancel()
  assert.deepEqual(requests, [
    { channelCount: 1, deviceId: { exact: 'usb-mic' } },
    { channelCount: 1 }
  ])
})

test('a missing selection reports the problem without trying a different input', async () => {
  const requests = []
  navigator.mediaDevices = {
    async getUserMedia({ audio }) {
      requests.push(audio.deviceId?.exact)
      throw new DOMException('Unplugged', 'OverconstrainedError')
    }
  }
  const events = []
  const recording = createRecording({
    prepare: async () => ({ ready: true, microphoneId: 'usb-mic' })
  }, (phase, result) => events.push(result.error || phase))
  await recording.toggle()
  assert.deepEqual(requests, ['usb-mic'])
  assert.deepEqual(events, ['starting', 'missingInput'])
})

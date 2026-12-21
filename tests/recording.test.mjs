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
    isReady: async () => true,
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

test('a missing model or a disconnected microphone leaves the controls ready for retry', async () => {
  const track = microphone()
  let ready = false
  const events = []
  const recording = createRecording({ isReady: async () => ready }, (phase, { error }) => {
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
    isReady: async () => true,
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
    isReady: async () => true,
    transcribe: async () => result
  }, (phase, value) => {
    if (phase === 'idle') done.resolve(value)
  })
  await recording.toggle()
  recording.toggle()
  assert.deepEqual(await done.promise, result)
})

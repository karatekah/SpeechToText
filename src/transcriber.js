const { execFile } = require('node:child_process')
const { existsSync } = require('node:fs')
const path = require('node:path')
const { library, languages } = require('./models')

const directory = path.join(__dirname, '..', '.local')
const executable = path.join(directory, 'whisper-cli.exe')
const sampleRate = 16000

async function checkRecognition(model = 'base') {
  if (!existsSync(executable)) return { ready: false, error: 'setup' }
  if (!await library.installed(model)) return { ready: false, error: 'model' }
  return { ready: true }
}

// whisper-cli reads a mono, 16-bit PCM WAV from standard input.
function encodeWav(samples) {
  const bytes = samples.length * 2
  const wav = Buffer.alloc(44 + bytes)
  wav.write('RIFF')
  wav.writeUInt32LE(36 + bytes, 4)
  wav.write('WAVEfmt ', 8)
  wav.writeUInt32LE(16, 16)
  wav.writeUInt16LE(1, 20)
  wav.writeUInt16LE(1, 22)
  wav.writeUInt32LE(sampleRate, 24)
  wav.writeUInt32LE(sampleRate * 2, 28)
  wav.writeUInt16LE(2, 32)
  wav.writeUInt16LE(16, 34)
  wav.write('data', 36)
  wav.writeUInt32LE(bytes, 40)
  for (let i = 0; i < samples.length; i++) {
    const sample = Math.max(-1, Math.min(1, samples[i]))
    wav.writeInt16LE(Math.round(sample * 32767), 44 + i * 2)
  }
  return wav
}

async function transcribe(samples, { model = 'base', language = 'es' } = {}) {
  if (!(samples instanceof Float32Array)) throw new TypeError('Expected mono audio samples')
  if (!languages.includes(language)) throw new Error('Unknown language')
  // Skip accidental taps and near-silence, which can produce invented words.
  if (samples.length < sampleRate / 4 || !samples.some(s => Math.abs(s) >= 0.003)) return ''
  if (!(await checkRecognition(model)).ready) throw new Error('Missing engine or model')

  const wav = encodeWav(samples)
  const args = ['-m', 'ggml-' + model + '.bin', '-l', language, '-ng', '-np', '-otxt', '-of', '-', '-f', '-']
  return new Promise((resolve, reject) => {
    const child = execFile(executable, args, { cwd: directory, windowsHide: true },
      (error, text) => error ? reject(error) : resolve(text.trim().replace(/\s+/g, ' ')))
    child.stdin.on('error', reject)
    child.stdin.end(wav)
  })
}

module.exports = { checkRecognition, transcribe }

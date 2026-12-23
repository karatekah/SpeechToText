const { createHash } = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')
const { Readable } = require('node:stream')
const { pipeline } = require('node:stream/promises')

const source = 'https://huggingface.co/ggerganov/whisper.cpp/resolve/5359861c739e955e79d9a303bcbc70fb988958b1/'
const models = [
  { id: 'tiny', bytes: 77691713, sha256: 'be07e048e1e599ad46341c8d2a135645097a538221678b7acdd1b1919c6e1b21' },
  { id: 'base', bytes: 147951465, sha256: '60ed5bc3dd14eea856493d334349b405782ddcaf0028d4b5df4088345fba2efe' },
  { id: 'small', bytes: 487601967, sha256: '1be3a9b2063867b937e64e2ec7483364a79917e157fa98c5d94b5c1fffea987b' }
]

// Language tokens 0–98 in whisper.cpp b5907. These three multilingual
// vocabularies predate the separate Cantonese token in large-v3.
const languages = [
  'auto', 'en', 'zh', 'de', 'es', 'ru', 'ko', 'fr', 'ja', 'pt',
  'tr', 'pl', 'ca', 'nl', 'ar', 'sv', 'it', 'id', 'hi', 'fi',
  'vi', 'he', 'uk', 'el', 'ms', 'cs', 'ro', 'da', 'hu', 'ta',
  'no', 'th', 'ur', 'hr', 'bg', 'lt', 'la', 'mi', 'ml', 'cy',
  'sk', 'te', 'fa', 'lv', 'bn', 'sr', 'az', 'sl', 'kn', 'et',
  'mk', 'br', 'eu', 'is', 'hy', 'ne', 'mn', 'bs', 'kk', 'sq',
  'sw', 'gl', 'mr', 'pa', 'si', 'km', 'sn', 'yo', 'so', 'af',
  'oc', 'ka', 'be', 'tg', 'sd', 'gu', 'am', 'yi', 'lo', 'uz',
  'fo', 'ht', 'ps', 'tk', 'nn', 'mt', 'sa', 'lb', 'my', 'bo',
  'tl', 'mg', 'as', 'tt', 'haw', 'ln', 'ha', 'ba', 'jw', 'su'
]

function createLibrary(directory, { catalog = models, request = fetch } = {}) {
  const checks = new Map()
  let pending

  function entry(id) {
    const model = catalog.find(item => item.id === id)
    if (!model) throw new Error('Unknown model')
    return { ...model, file: path.join(directory, 'ggml-' + id + '.bin') }
  }

  async function verify({ file, sha256 }) {
    const hash = createHash('sha256')
    for await (const chunk of fs.createReadStream(file)) hash.update(chunk)
    return hash.digest('hex') === sha256
  }

  function fingerprint(model) {
    const stat = fs.statSync(model.file, { throwIfNoEntry: false })
    if (!stat?.isFile() || stat.size !== model.bytes) return null
    return [stat.ino, stat.ctimeMs, stat.mtimeMs].join(':')
  }

  async function installed(id) {
    const model = entry(id)
    const stamp = fingerprint(model)
    if (!stamp) return false
    // Share in-flight checks and avoid re-reading hundreds of MiB on every take.
    if (checks.get(id)?.stamp !== stamp) {
      checks.set(id, { stamp, valid: verify(model).catch(() => false) })
    }
    return checks.get(id).valid
  }

  async function download(model, signal, progress) {
    const { file, bytes, sha256 } = model
    const partial = file + '.part'
    const response = await request(source + path.basename(file), { signal })
    if (!response.ok || !response.body) throw new Error('Download failed')
    const hash = createHash('sha256')
    let received = 0
    let percent = 0
    try {
      // Destroying the Node stream also cancels a blocked read on the HTTP body.
      await pipeline(Readable.fromWeb(response.body), async function* (chunks) {
        for await (const chunk of chunks) {
          received += chunk.length
          if (received > bytes) throw new Error('Invalid model size')
          hash.update(chunk)
          const next = Math.floor(99 * received / bytes)
          if (next > percent) {
            percent = next
            progress(percent)
          }
          yield chunk
        }
      }, fs.createWriteStream(partial), { signal })
      signal.throwIfAborted()
      if (received !== bytes || hash.digest('hex') !== sha256) throw new Error('Invalid model checksum')
      fs.renameSync(partial, file)
      checks.set(model.id, { stamp: fingerprint(model), valid: true })
      progress(100)
    } finally {
      fs.rmSync(partial, { force: true })
    }
  }

  async function install(id, progress = () => {}) {
    const model = entry(id)
    if (pending) throw new Error('Download in progress')
    const controller = new AbortController()
    const done = installed(id).then(valid => {
      if (!valid) return download(model, controller.signal, progress)
    })
    pending = { id, controller, done }
    try {
      await done
    } finally {
      pending = undefined
    }
  }

  function cancel(id = pending?.id) {
    if (!pending || pending.id !== id) return
    pending.controller.abort()
    // The caller of install receives the error. Shutdown only needs to wait for cleanup.
    return pending.done.catch(() => {})
  }

  function list() {
    return Promise.all(catalog.map(async ({ id, bytes }) => ({
      id, bytes, installed: await installed(id)
    })))
  }

  function remove(id, activeId) {
    const { file } = entry(id)
    if (id === activeId || id === pending?.id) throw new Error('Model in use')
    fs.rmSync(file, { force: true })
    checks.delete(id)
  }

  return { installed, install, list, remove, cancel }
}

const library = createLibrary(path.join(__dirname, '..', '.local'))
module.exports = { createLibrary, library, models, languages }

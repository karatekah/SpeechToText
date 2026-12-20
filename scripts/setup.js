const { execFileSync } = require('node:child_process')
const { hash } = require('node:crypto')
const { existsSync, mkdirSync, readFileSync, renameSync } = require('node:fs')
const path = require('node:path')

if (process.platform !== 'win32' || process.arch !== 'x64') {
  throw new Error('SpeechToText requires Windows x64.')
}

const directory = path.join(__dirname, '..', '.local')
mkdirSync(directory, { recursive: true })

function download(url, checksum) {
  const file = path.join(directory, path.basename(url))
  if (existsSync(file) && hash('sha256', readFileSync(file)) === checksum) return file

  console.log('Downloading ' + path.basename(file))
  const partial = file + '.part'
  execFileSync('curl.exe', ['-fL', '--retry', '2', '-o', partial, url], { stdio: 'inherit' })
  if (hash('sha256', readFileSync(partial)) !== checksum) {
    throw new Error('Checksum mismatch. Run npm run setup again.')
  }
  renameSync(partial, file)
  return file
}

const archive = download(
  'https://github.com/ggml-org/whisper.cpp/releases/download/b5907/whisper-bin-x64.zip',
  'ecca07b277d943e9b9f4712856a144b857271a6b333104e511e1988e80db582b'
)
execFileSync('tar.exe', [
  '-xf', archive, '-C', directory, '--strip-components', '1',
  'Release/whisper-cli.exe', 'Release/whisper.dll', 'Release/ggml*.dll'
])

download(
  'https://huggingface.co/ggerganov/whisper.cpp/resolve/5359861c739e955e79d9a303bcbc70fb988958b1/ggml-base.bin',
  '60ed5bc3dd14eea856493d334349b405782ddcaf0028d4b5df4088345fba2efe'
)
console.log('Ready for offline dictation. Run npm start.')

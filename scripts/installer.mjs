import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { hash } from 'node:crypto'
import { NtExecutable, NtExecutableResource, Data, Resource } from 'resedit'
import pkg from '../package.json' with { type: 'json' }
import { library } from '../src/models.js'

if (process.platform !== 'win32' || process.arch !== 'x64') throw new Error('Build on Windows x64')
if (!await library.installed('base')) throw new Error('Run npm run setup to prepare Base')
const work = path.resolve('.local/release')
const output = path.resolve('dist')
fs.mkdirSync(work, { recursive: true })
fs.mkdirSync(output, { recursive: true })
const archive = path.join(work, 'nsis.7z')
const digest = '44755ffcf6401ef358369fa80fb4351d7d0d649d8d3deda39a8d29035cbb9747'
const sha = file => hash('sha256', fs.readFileSync(file))
if (!fs.existsSync(archive) || sha(archive) !== digest) {
  execFileSync('curl.exe', ['-fsSL', '--retry', '2', '-o', archive,
    'https://github.com/electron-userland/electron-builder-binaries/releases/download/nsis-3.0.5.0/nsis-3.0.5.0.7z'])
}
if (sha(archive) !== digest) throw new Error('NSIS checksum mismatch')
const folder = fs.mkdtempSync(path.join(work, 'stage-'))
const root = path.join(folder, 'payload')
const app = path.join(root, 'resources/app')
const engine = path.join(app, '.local')
const electron = path.resolve('node_modules/electron/dist')
const file = path.join(output, 'SpeechToText-' + pkg.version + '-win-x64.exe')

function brand() {
  const png = fs.readFileSync('src/tray.png')
  const header = Buffer.alloc(22)
  header.writeUInt16LE(1, 2)
  header.writeUInt16LE(1, 4)
  header[6] = header[7] = 32
  header.writeUInt16LE(1, 10)
  header.writeUInt16LE(32, 12)
  header.writeUInt32LE(png.length, 14)
  header.writeUInt32LE(22, 18)
  const ico = Buffer.concat([header, png])
  fs.writeFileSync(path.join(folder, 'app.ico'), ico)
  const exe = NtExecutable.from(fs.readFileSync(path.join(electron, 'electron.exe')), { ignoreCert: true })
  const resources = NtExecutableResource.from(exe)
  Resource.IconGroupEntry.replaceIconsForResource(resources.entries, 1, 1033,
    Data.IconFile.from(ico).icons.map(item => item.data))
  const [info] = Resource.VersionInfo.fromEntries(resources.entries)
  const version = pkg.version.split('.').map(Number)
  info.setFileVersion(...version, 0, 1033)
  info.setProductVersion(...version, 0, 1033)
  info.setStringValues({ lang: 1033, codepage: 1200 }, {
    CompanyName: 'karatekah', ProductName: pkg.productName, FileDescription: pkg.productName,
    InternalName: pkg.productName, OriginalFilename: 'SpeechToText.exe'
  })
  info.outputToResourceEntries(resources.entries)
  resources.outputResource(exe)
  fs.writeFileSync(path.join(root, 'SpeechToText.exe'), Buffer.from(exe.generate()))
}

try {
  execFileSync('tar.exe', ['-xf', archive, '-C', folder])
  // NSIS reads the unmarked UTF-8 captions as Windows-1252 on Spanish systems.
  const spanish = path.join(folder, 'Contrib', 'Language files', 'Spanish.nlf')
  const captions = fs.readFileSync(spanish, 'utf8').replace(/^\uFEFF/, '')
  fs.writeFileSync(spanish, '\uFEFF' + captions)
  fs.mkdirSync(engine, { recursive: true })
  fs.mkdirSync(path.join(app, 'src'))
  for (const name of fs.readdirSync(electron)) {
    if (['electron.exe', 'resources'].includes(name)) continue
    fs.cpSync(path.join(electron, name), path.join(root, name), { recursive: true })
  }
  brand()
  const { name, productName, version, main } = pkg
  fs.writeFileSync(path.join(app, 'package.json'), JSON.stringify({ name, productName, version, main }))
  for (const name of fs.readdirSync('src')) {
    if (/\.(m?js|html|css|svg|png)$/.test(name)) fs.copyFileSync(path.join('src', name), path.join(app, 'src', name))
  }
  for (const name of ['whisper-cpp-LICENSE.txt', 'whisper-model-LICENSE.txt']) {
    fs.copyFileSync(path.join('scripts', name), path.join(root, name))
  }
  const whisper = '.local/whisper-bin-x64.zip'
  if (sha(whisper) !== 'ecca07b277d943e9b9f4712856a144b857271a6b333104e511e1988e80db582b') {
    throw new Error('Run npm run setup to repair the Whisper archive')
  }
  execFileSync('tar.exe', ['-xf', whisper, '-C', engine, '--strip-components', '1',
    'Release/whisper-cli.exe', 'Release/whisper.dll', 'Release/ggml*.dll'])
  for (const name of ['windows-input.exe', 'ggml-base.bin']) {
    fs.copyFileSync(path.join('.local', name), path.join(engine, name))
  }

  // Only remove files shipped by this installer. Preserve user-created files.
  const remove = fs.readdirSync(root, { recursive: true }).sort().reverse().map(name => {
    const op = fs.statSync(path.join(root, name)).isDirectory() ? 'RMDir' : 'Delete'
    return op + ' "$INSTDIR\\' + name + '"'
  })
  fs.writeFileSync(path.join(folder, 'remove.nsh'), remove.join('\r\n'))
  execFileSync(path.join(folder, 'Bin/makensis.exe'), [
    '/V2', '/DROOT=' + folder, '/DOUTPUT=' + file, '/DVERSION=' + version,
    path.resolve('scripts/windows.nsi')
  ], { stdio: 'inherit' })
  fs.writeFileSync(file + '.sha256', sha(file) + '  ' + path.basename(file) + '\n')
  console.log(file)
} finally {
  fs.rmSync(folder, { recursive: true, force: true })
}

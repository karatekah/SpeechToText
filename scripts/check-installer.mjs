import { checkLaunch } from './check-launch.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { hash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import pkg from '../package.json' with { type: 'json' }
import { createLibrary } from '../src/models.js'

const name = pkg.productName + '-' + pkg.version + '-win-x64.exe'
const file = path.resolve('dist', name)
const checksum = hash('sha256', fs.readFileSync(file))
assert.equal(fs.readFileSync(file + '.sha256', 'utf8').trim(), checksum + '  ' + name)
const folder = fs.mkdtempSync(path.resolve('.local', 'installer-test-'))
const root = path.join(folder, pkg.productName)
const app = path.join(root, 'resources/app')
const runtime = path.join(app, '.local')
try {
  const installer = path.join(folder, name)
  fs.copyFileSync(file, installer)
  const start = performance.now()
  execFileSync(installer, ['/S', '/EXTRACT'], { windowsHide: true, timeout: 180000 })
  console.log('Extracted in', Math.round(performance.now() - start), 'ms')
  const metadata = JSON.parse(fs.readFileSync(path.join(app, 'package.json')))
  assert.equal(metadata.version, pkg.version)
  assert.equal(metadata.productName, 'TapBeak')
  assert.equal(metadata.name, 'tapbeak')
  assert.equal(metadata.license, 'MIT')
  assert.deepEqual(fs.readFileSync(path.join(root, 'TapBeak-LICENSE.txt')), fs.readFileSync('LICENSE'))
  assert.deepEqual(fs.readFileSync(path.join(app, 'src/tapbeak.ico')), fs.readFileSync('src/tapbeak.ico'))
  for (const file of ['TapBeak.exe', 'LICENSE', 'LICENSES.chromium.html',
    'whisper-cpp-LICENSE.txt', 'whisper-model-LICENSE.txt']) assert.ok(fs.existsSync(path.join(root, file)), file)
  for (const file of ['whisper-cli.exe', 'windows-input.exe', 'whisper.dll']) {
    assert.ok(fs.existsSync(path.join(runtime, file)), file)
  }
  assert.ok(await createLibrary(runtime).installed('base'))
  assert.deepEqual(fs.readdirSync(app).sort(), ['.local', 'package.json', 'src'])
  for (const file of fs.readdirSync(runtime)) {
    assert.match(file, /^(whisper-cli\.exe|windows-input\.exe|ggml-base\.bin|whisper\.dll|ggml[\w-]*\.dll)$/)
  }
  assert.ok(!fs.existsSync(path.join(root, 'Uninstall.exe')))
  console.log('PASS installer identity, licenses, checksum, offline runtime, model integrity and file selection')
  await checkLaunch(root, path.join(folder, 'profile'))
} finally {
  fs.rmSync(folder, { recursive: true, force: true, maxRetries: 5 })
}

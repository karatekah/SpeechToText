const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const os = require('node:os')
const { createHash } = require('node:crypto')
const { createLibrary } = require('../src/models')

function library(t, request) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'speech-models-'))
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }))
  const sha256 = createHash('sha256').update('model').digest('hex')
  const catalog = ['tiny', 'base'].map(id => ({ id, bytes: 5, sha256 }))
  return { directory, models: createLibrary(directory, { catalog, request }) }
}

test('a verified model becomes available offline and a second install reuses it', async t => {
  let requests = 0
  const { directory, models } = library(t, async url => {
    assert.match(url, /^https:\/\/huggingface\.co\/ggerganov\/whisper\.cpp\/resolve\/[a-f0-9]{40}\/ggml-tiny\.bin$/)
    requests++
    return new Response('model')
  })
  const progress = []
  assert.equal(await models.installed('tiny'), false)
  await models.install('tiny', percent => progress.push(percent))
  assert.equal(await models.installed('tiny'), true)
  assert.equal(progress.at(-1), 100)
  assert.deepEqual(fs.readdirSync(directory), ['ggml-tiny.bin'])
  await models.install('tiny')
  assert.equal(requests, 1)
})

test('the library checks local files, rejects bad downloads and protects the active model', async t => {
  const { directory, models } = library(t, async () => new Response('wrong'))
  fs.writeFileSync(path.join(directory, 'ggml-base.bin'), 'model')
  fs.writeFileSync(path.join(directory, 'ggml-tiny.bin'), 'wrong')
  assert.deepEqual((await models.list()).map(item => item.installed), [false, true])
  await assert.rejects(models.install('tiny'), /checksum/)
  assert.equal(await models.installed('tiny'), false)
  assert.throws(() => models.remove('base', 'base'))
  assert.equal(await models.installed('base'), true)
  await assert.rejects(models.install('../bad'), /Unknown model/)
  assert.throws(() => models.remove('../bad', 'base'), /Unknown model/)
  models.remove('tiny', 'base')
  assert.deepEqual(fs.readdirSync(directory), ['ggml-base.bin'])
})

test('cancelling a download releases the slot, discards partial data and permits retry', async t => {
  const { directory, models } = library(t, async () => new Response('model'))
  const first = models.install('tiny', () => models.cancel('tiny'))
  await assert.rejects(models.install('base'), /in progress/)
  assert.throws(() => models.remove('tiny', 'base'))
  await assert.rejects(first, { name: 'AbortError' })
  assert.deepEqual(fs.readdirSync(directory), [])
  await models.install('tiny')
  assert.equal(await models.installed('tiny'), true)
})

test('shutdown can wait for cleanup even if the server stops sending data', async t => {
  const started = Promise.withResolvers()
  const { directory, models } = library(t, async () => new Response(new ReadableStream({
    start(controller) { controller.enqueue(Buffer.from('mo')) }
  })))
  const download = models.install('tiny', started.resolve)
  await started.promise
  await new Promise(resolve => setImmediate(resolve))
  const cleanup = models.cancel()
  assert.ok(cleanup)
  await assert.rejects(download, { name: 'AbortError' })
  await cleanup
  assert.deepEqual(fs.readdirSync(directory), [])
})

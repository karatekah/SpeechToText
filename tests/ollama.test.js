const test = require('node:test')
const assert = require('node:assert/strict')
const { createOllama } = require('../src/ollama')

const local = { name: 'qwen2.5:0.5b', details: { format: 'gguf' } }

test('model discovery runs on demand and excludes cloud models, aliases and invalid names', async () => {
  const calls = []
  const ollama = createOllama(async (url, options) => {
    calls.push(url)
    assert.equal(options.redirect, 'error')
    assert.ok(options.signal instanceof AbortSignal)
    return Response.json({ models: [
      local, local, { ...local, name: 'team/editor:latest' },
      { ...local, name: 'editor:cloud' }, { ...local, name: 'editor:8b-cloud' },
      { ...local, name: 'alias', remote_model: 'upstream' },
      { ...local, name: 'other', remote_host: 'https://example.com' },
      { name: 'unknown' }, null, { ...local, name: '../file' }
    ] })
  })
  assert.deepEqual(calls, [])
  assert.deepEqual(await ollama.list(), [local.name, 'team/editor:latest'])
  assert.deepEqual(calls, ['http://127.0.0.1:11434/api/tags'])
})

test('an empty library is distinct from an unavailable or invalid service', async () => {
  assert.deepEqual(await createOllama(async () => Response.json({ models: [] })).list(), [])
  for (const reply of [new Response('offline', { status: 503 }), Response.json({}), new Response('html')]) {
    await assert.rejects(createOllama(async () => reply).list())
  }
})

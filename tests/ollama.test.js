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

const details = { ...local, capabilities: ['completion'] }
const options = { textModel: local.name }
function response(text) {
  return { done: true, done_reason: 'stop', message: { role: 'assistant', content: JSON.stringify({ text }) } }
}

test('a local completion check precedes every edit and only the chat receives the dictation', async () => {
  const calls = []
  const ollama = createOllama(async (url, init) => {
    assert.equal(init.redirect, 'error')
    assert.equal(init.method, 'POST')
    assert.ok(init.signal instanceof AbortSignal)
    calls.push({ url, ...JSON.parse(init.body) })
    return Response.json(url.endsWith('/show') ? details : response('Hola, ¿cómo estás?'))
  })
  const raw = 'eh hola como estas'
  assert.equal(await ollama.improve(raw, options), 'Hola, ¿cómo estás?')
  const model = local.name + ':local'
  assert.deepEqual(calls[0], { url: 'http://127.0.0.1:11434/api/show', model })
  const chat = calls[1]
  assert.equal(chat.url, 'http://127.0.0.1:11434/api/chat')
  assert.equal(chat.model, model)
  assert.equal(chat.stream, false)
  assert.equal(chat.messages[0].role, 'system')
  assert.match(chat.messages[0].content, /grammar.*punctuation.*filler/i)
  assert.deepEqual(chat.messages[1], { role: 'user', content: raw })
})

test('missing, remote and embedding models never receive text', async () => {
  const calls = []
  for (const item of [{}, { ...details, remote_host: 'upstream' }, { ...details, remote_model: 'other' },
    { ...details, capabilities: ['embedding'] }, { ...details, capabilities: 'completion' }]) {
    const ollama = createOllama(async (url, init) => {
      calls.push([url, JSON.parse(init.body)])
      return Response.json(item)
    })
    await assert.rejects(ollama.improve('Private', options))
    await assert.rejects(ollama.improve('Private', { textModel: 'other:cloud' }))
  }
  assert.equal(calls.length, 5)
  assert.doesNotMatch(JSON.stringify(calls), /chat|Private/)
})

test('only complete, nonempty, structured text is usable for automatic insertion', async () => {
  const valid = response('Hola.')
  for (const result of [{}, { ...valid, done: false }, { ...valid, done_reason: 'length' },
    { ...valid, remote_model: 'other' }, { ...valid, message: { ...valid.message, tool_calls: [{}] } },
    { ...valid, message: { role: 'assistant', content: 'Explanation' } },
    response('   '), response('Hola\u0000'), response(123)]) {
    const ollama = createOllama(async url => Response.json(url.endsWith('/show') ? details : result))
    await assert.rejects(ollama.improve('Hola', options))
  }
})

test('aborting a stalled request stops the edit without retries', async () => {
  const started = Promise.withResolvers()
  const cancel = new AbortController()
  const ollama = createOllama(async (url, { signal }) => {
    if (url.endsWith('/show')) return Response.json(details)
    started.resolve()
    return new Promise((_, reject) => signal.addEventListener('abort', () => reject(signal.reason)))
  })
  const pending = ollama.improve('Hola', options, cancel.signal)
  await started.promise
  cancel.abort()
  await assert.rejects(pending, { name: 'AbortError' })
})

test('custom style applies to one request and never becomes part of the dictated phrase', async () => {
  const requests = []
  const ollama = createOllama(async (url, init) => {
    if (url.endsWith('/show')) return Response.json(details)
    requests.push(JSON.parse(init.body).messages)
    return Response.json(response('Hola.'))
  })
  const instructions = 'Preserve HTTP and SQL.'
  await ollama.improve('hola', { ...options, instructions })
  await ollama.improve('hola', options)
  assert.deepEqual(JSON.parse(requests[0][1].content), { style: instructions, text: 'hola' })
  assert.ok(!JSON.stringify(requests[1]).includes(instructions))
})

test('language-specific examples never mix languages or override automatic detection', async () => {
  const messages = []
  const ollama = createOllama(async (url, init) => {
    if (url.endsWith('/show')) return Response.json(details)
    messages.push(JSON.parse(init.body).messages)
    return Response.json(response('OK.'))
  })
  for (const language of ['es', 'en', 'it', 'auto']) {
    await ollama.improve('OK', { ...options, language })
    assert.deepEqual(messages.at(-1).at(-1), { role: 'user', content: 'OK' })
  }
  assert.match(messages[0][0].content, /Spanish/)
  assert.match(messages[1][0].content, /English/)
  assert.match(messages[2][0].content, /Italian/)
  assert.doesNotMatch(JSON.stringify(messages[0]), /apples/)
  assert.doesNotMatch(JSON.stringify(messages[1]), /días/)
  assert.equal(messages[3].length, 2)
})

test('voice tasks keep source material separate from instructions and support multiline drafts', async () => {
  const chats = []
  const ai = createOllama(async (url, init) => {
    if (url.endsWith('/show')) return Response.json(details)
    chats.push(JSON.parse(init.body))
    return Response.json(response('Hola,\nAna.'))
  })
  for (const instruction of ['Resume', 'Translate into English', 'Redacta una carta']) {
    const source = instruction.startsWith('Redacta') ? '' : 'Texto'
    assert.equal(await ai.assist(instruction, source, local.name), 'Hola,\nAna.')
    const chat = chats.at(-1)
    assert.equal(chat.model, local.name + ':local')
    assert.match(chat.messages[0].content, /summarize.*translate.*draft/i)
    assert.deepEqual(JSON.parse(chat.messages[1].content), { instruction, source })
  }
})

test('the assistant rejects invalid inputs without contacting a model', async () => {
  let calls = 0
  const ai = createOllama(async () => { calls++ })
  for (const args of [[' ', ''], ['x', null], ['x', 'a'.repeat(12001)], ['x'.repeat(2001), '']]) {
    await assert.rejects(ai.assist(...args, local.name))
  }
  await assert.rejects(ai.assist('Summarize', 'private', 'test:cloud'))
  assert.equal(calls, 0)
})

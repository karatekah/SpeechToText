const test = require('node:test')
const assert = require('node:assert/strict')
const { createDictation } = require('../src/dictation')

test('the stop shortcut cannot redirect the current phrase to a new field', async () => {
  let focus = 'first'
  let target
  const fields = { first: '', second: '' }
  const input = {
    async capture() {
      target = focus
      return true
    },
    async insert(text) {
      if (target !== focus) return false
      fields[focus] += text
      return true
    },
    clear() { target = undefined }
  }
  const dictation = createDictation(input, async () => 'Buenos días.')
  dictation.start(true)
  focus = 'second'
  dictation.start(true)
  assert.deepEqual(await dictation.finish(), { text: 'Buenos días.', delivery: 'manual' })
  assert.deepEqual(fields, { first: '', second: '' })

  dictation.reset()
  dictation.start(true)
  assert.equal((await dictation.finish()).delivery, 'sent')
  assert.deepEqual(fields, { first: '', second: 'Buenos días.' })
})

test('an unavailable Windows helper never discards a finished transcript', async () => {
  const input = {
    capture: async () => true,
    insert: async () => { throw new Error('Helper closed') }
  }
  const dictation = createDictation(input, async () => 'Mañana.')
  dictation.start(true)
  assert.deepEqual(await dictation.finish(), { text: 'Mañana.', delivery: 'manual' })
})

test('a delayed transcript cannot use a later recording’s destination', async () => {
  const pending = Promise.withResolvers()
  const output = []
  const input = {
    capture: async () => true,
    insert: async text => { output.push(text); return true },
    clear() {}
  }
  const dictation = createDictation(input, () => pending.promise)
  dictation.start(true)
  const first = dictation.finish()
  dictation.reset()
  dictation.start(true)
  pending.resolve('Anterior')
  assert.equal((await first).delivery, 'manual')
  assert.deepEqual(output, [])
})

test('button recordings stay in the editor even when stopped by shortcut', async () => {
  const dictation = createDictation({}, async () => 'Solo local.')
  dictation.start(false)
  dictation.start(true)
  assert.deepEqual(await dictation.finish(), { text: 'Solo local.' })
})

test('the first command selects the recognition model for the entire take', async () => {
  const dictation = createDictation({}, async (_, options) => options.model)
  dictation.start(false, { model: 'tiny' })
  dictation.start(false, { model: 'base' })
  assert.equal((await dictation.finish()).text, 'tiny')
  dictation.reset()
  dictation.start(false, { model: 'small' })
  assert.equal((await dictation.finish()).text, 'small')
})

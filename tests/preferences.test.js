const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const os = require('node:os')
const { readPreferences, savePreferences } = require('../src/preferences')

function profile(t) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'speech-to-text-'))
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }))
  return path.join(directory, 'preferences.json')
}

test('automatic insertion is on by default and can stay off across restarts', t => {
  const file = profile(t)
  const initial = readPreferences(file)
  assert.equal(initial.autoInsert, true)
  savePreferences(file, { ...initial, autoInsert: false, transcript: 'Private text' })
  assert.equal(readPreferences(file).autoInsert, false)
  assert.doesNotMatch(fs.readFileSync(file, 'utf8'), /Private text/)
})

test('unreadable or invalid preferences keep dictation local until repaired', t => {
  const file = profile(t)
  for (const invalid of ['{', 'null', '{"autoInsert":"false"}']) {
    fs.writeFileSync(file, invalid)
    assert.equal(readPreferences(file).autoInsert, false)
  }
  savePreferences(file, { autoInsert: true })
  assert.equal(readPreferences(file).autoInsert, true)
})

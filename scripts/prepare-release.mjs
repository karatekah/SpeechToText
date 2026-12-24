import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { hash } from 'node:crypto'
import pkg from '../package.json' with { type: 'json' }
import lock from '../package-lock.json' with { type: 'json' }

assert.equal(pkg.version, lock.version)
assert.equal(pkg.version, lock.packages[''].version)
const tag = 'v' + pkg.version
const name = 'SpeechToText-' + pkg.version + '-win-x64.exe'
const file = path.join('dist', name)
const digest = hash('sha256', fs.readFileSync(file))
assert.equal(fs.readFileSync(file + '.sha256', 'utf8').trim(), digest + '  ' + name)

const body = []
for (const dir of ['docs', 'docs/es']) {
  const guide = dir === 'docs' ? 'README.md' : 'docs/es/README.md'
  const release = path.join(dir, 'RELEASES.md')
  for (const doc of [guide, release]) {
    const text = fs.readFileSync(doc, 'utf8')
    assert.ok(text.includes(name), doc + ' needs the current installer name')
    for (const [, url] of text.matchAll(/(?:src="|\]\()([^)"]+)/g)) {
      if (url.startsWith('https://') || url.startsWith('#')) continue
      const target = path.join(path.dirname(doc), url.split('#')[0])
      assert.ok(fs.existsSync(target), 'Broken link: ' + target)
    }
  }
  const notes = fs.readFileSync(release, 'utf8').trim()
  const base = 'https://github.com/karatekah/SpeechToText/blob/' + tag + '/' + dir + '/'
  body.push(notes.replace(/\]\(([^)]+)\)/g, (_, link) => '](' + new URL(link, base).href + ')'))
}
body.push('## SHA-256\n\n    ' + digest + '  ' + name)
const notes = path.join('dist', tag + '.md')
fs.writeFileSync(notes, body.join('\n\n---\n\n') + '\n')
console.log('Ready for review:', file, file + '.sha256', notes)

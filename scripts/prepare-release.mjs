import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { hash } from 'node:crypto'
import pkg from '../package.json' with { type: 'json' }
import lock from '../package-lock.json' with { type: 'json' }

assert.equal(pkg.version, lock.version)
assert.equal(pkg.version, lock.packages[''].version)
assert.equal(pkg.name, lock.name)
assert.equal(pkg.name, lock.packages[''].name)
assert.equal(pkg.productName, 'TapBeak')
assert.equal(pkg.license, 'MIT')
assert.equal(pkg.license, lock.packages[''].license)
const tag = 'v' + pkg.version
const name = pkg.productName + '-' + pkg.version + '-win-x64.exe'
const file = path.join('dist', name)
const digest = hash('sha256', fs.readFileSync(file))
assert.equal(fs.readFileSync(file + '.sha256', 'utf8').trim(), digest + '  ' + name)

const repo = 'https://github.com/karatekah/TapBeak'
assert.equal(pkg.repository.url, 'git+' + repo + '.git')
const download = repo + '/releases/download/' + tag + '/' + name
const body = []
for (const dir of ['docs', 'docs/es']) {
  const guide = dir === 'docs' ? 'README.md' : 'docs/es/README.md'
  const release = path.join(dir, 'RELEASES.md')
  for (const doc of [guide, release]) {
    const text = fs.readFileSync(doc, 'utf8')
    for (const url of [download, download + '.sha256']) {
      assert.ok(text.includes('](' + url + ')'), doc + ' needs a link to ' + url)
    }
    for (const [, url] of text.matchAll(/(?:src(?:set)?="|\]\()([^)"]+)/g)) {
      if (url.startsWith('https://') || url.startsWith('#')) continue
      const target = path.join(path.dirname(doc), url.split('#')[0])
      assert.ok(fs.existsSync(target), 'Broken link: ' + target)
    }
  }
  const notes = fs.readFileSync(release, 'utf8').trim()
  const base = repo + '/blob/' + tag + '/' + dir + '/'
  body.push(notes.replace(/\]\(([^)]+)\)/g, (_, link) => '](' + new URL(link, base).href + ')'))
}
body.push('## SHA-256\n\n    ' + digest + '  ' + name)
const notes = path.join('dist', tag + '.md')
fs.writeFileSync(notes, body.join('\n\n---\n\n') + '\n')
console.log('Ready for review:', file, file + '.sha256', notes)

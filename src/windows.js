const { spawn } = require('node:child_process')
const path = require('node:path')
const { createInterface } = require('node:readline')

function openInput() {
  const worker = spawn(path.join(__dirname, '..', '.local', 'windows-input.exe'),
    [String(process.pid)], { windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'] })
  const lines = createInterface({ input: worker.stdout })
  let pending
  let closed = false

  function close() {
    if (closed) return
    closed = true
    pending?.(false)
    if (worker.exitCode === null) worker.kill()
  }
  worker.on('error', close)
  worker.stdin.on('error', close)
  worker.on('exit', close)
  lines.on('line', line => pending?.(line === 'ready' || line === 'ok'))

  function request(command) {
    if (closed || pending) return Promise.resolve(false)
    return new Promise(resolve => {
      const timer = setTimeout(close, 2000)
      pending = result => {
        clearTimeout(timer)
        pending = undefined
        resolve(result)
      }
      worker.stdin.write(command + '\n')
    })
  }

  return {
    capture: () => request('capture'),
    insert: text => request('insert ' + Buffer.from(text).toString('base64')),
    clear: () => { if (!closed) worker.stdin.write('clear\n') },
    close
  }
}

module.exports = { openInput }

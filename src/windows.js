const { spawn } = require('node:child_process')
const path = require('node:path')
const { createInterface } = require('node:readline')

function openInput() {
  let worker
  let pending

  function close() {
    const child = worker
    worker = undefined
    pending?.(false)
    if (child?.exitCode === null) child.kill()
  }

  function connect() {
    const child = spawn(path.join(__dirname, '..', '.local', 'windows-input.exe'),
      [String(process.pid)], { windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'] })
    worker = child
    const disconnect = () => { if (child === worker) close() }
    child.on('error', disconnect)
    child.stdin.on('error', disconnect)
    child.on('exit', disconnect)
    const lines = createInterface({ input: child.stdout })
    lines.on('error', disconnect)
    lines.on('line', line => {
      if (child === worker) pending?.(line === 'ready' || line === 'ok')
    })
  }

  function request(command) {
    if (!worker || pending) return Promise.resolve(false)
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

  connect()
  return {
    capture() {
      // Only a new take can reconnect. Retrying an insertion could duplicate the text.
      if (!worker) connect()
      return request('capture')
    },
    insert: text => request('insert ' + Buffer.from(text).toString('base64')),
    clear: () => worker?.stdin.write('clear\n'),
    close
  }
}

module.exports = { openInput }

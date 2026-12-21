const { ipcRenderer } = require('electron')

window.addEventListener('DOMContentLoaded', () => {
  const time = document.querySelector('time')
  const cancel = document.querySelector('button')
  const spanish = navigator.language.startsWith('es')
  document.documentElement.lang = spanish ? 'es' : 'en'
  cancel.querySelector('span').textContent = spanish ? 'Cancelar' : 'Cancel'
  cancel.addEventListener('click', () => ipcRenderer.send('indicator:cancel'))

  let timer
  ipcRenderer.on('indicator:display', (_, phase, message) => {
    clearInterval(timer)
    document.body.dataset.phase = phase
    document.querySelector('#message').textContent = message
    if (phase !== 'recording') return

    const started = performance.now()
    time.textContent = '00:00'
    timer = setInterval(() => {
      const elapsed = Math.floor((performance.now() - started) / 1000)
      const minutes = String(Math.floor(elapsed / 60)).padStart(2, '0')
      const seconds = String(elapsed % 60).padStart(2, '0')
      time.textContent = minutes + ':' + seconds
    }, 1000)
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearInterval(timer)
  })
})

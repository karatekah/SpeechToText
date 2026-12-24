import { createRecording } from './recording.mjs'

export function createAssistant(label, transcript, messages) {
  const api = window.dictation
  const button = document.querySelector('#assistant')
  const dialog = document.querySelector('#assistantDialog')
  const command = document.querySelector('#command')
  const voice = document.querySelector('#voice')
  const status = document.querySelector('#assistantStatus')
  const discard = document.querySelector('#discard')
  let busy = false
  let hint
  button.textContent = label('Assistant', 'Asistente')
  document.querySelector('#assistantTitle').textContent = label('AI assistant', 'Asistente de IA')
  command.placeholder = label('Speak or type an instruction', 'Di o escribe una instrucción')
  command.setAttribute('aria-label', command.placeholder)
  discard.textContent = label('Discard', 'Descartar')
  const speak = label('Speak', 'Hablar')
  voice.textContent = speak

  const recorder = createRecording({ prepare: api.prepare, transcribe: api.instruction }, (phase, result) => {
    busy = phase !== 'idle'
    const recording = phase === 'recording'
    voice.disabled = busy && !recording
    command.disabled = busy
    discard.disabled = busy && !recording
    voice.textContent = recording ? label('Stop', 'Detener') : speak
    if (result.text) command.value = result.text
    status.textContent = result.error ? messages[result.error] : busy ? messages[phase] : hint
    api.indicate(phase, status.textContent)
  })

  function open() {
    if (button.disabled || document.querySelector('dialog[open], #settings:not([hidden])')) return
    api.assistantOpen(true)
    status.textContent = hint
    command.value = ''
    dialog.showModal()
    command.focus()
  }
  button.addEventListener('click', open)
  voice.addEventListener('click', recorder.toggle)
  api.onAssistant(() => {
    if (!dialog.open) open()
    if (!dialog.open) return
    api.showAssistant()
    recorder.toggle()
  })
  api.onCancel(recorder.cancel)
  function close() {
    recorder.cancel()
    if (!busy) dialog.close()
  }
  discard.addEventListener('click', close)
  dialog.addEventListener('cancel', event => { event.preventDefault(); close() })
  dialog.addEventListener('close', () => {
    command.value = ''
    api.assistantOpen(false)
  })
  return {
    get open() { return dialog.open },
    configure(values) {
      hint = values.assistantRegistered ? label('Ctrl + Shift + Enter', 'Ctrl + Mayús + Intro')
        : values.assistantShortcut ? label('Shortcut unavailable. Use Speak.', 'Atajo ocupado. Usa Hablar.')
        : label('Voice instruction', 'Instrucción de voz')
      button.title = hint
    }
  }
}

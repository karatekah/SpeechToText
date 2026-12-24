import { createRecording } from './recording.mjs'

export function createAssistant(label, transcript, messages) {
  const api = window.dictation
  const button = document.querySelector('#assistant')
  const dialog = document.querySelector('#assistantDialog')
  const command = document.querySelector('#command')
  const voice = document.querySelector('#voice')
  const status = document.querySelector('#assistantStatus')
  const discard = document.querySelector('#discard')
  const source = document.querySelector('#sourceMode')
  const generate = document.querySelector('#generate')
  const apply = document.querySelector('#applyProposal')
  const proposal = document.querySelector('#proposal')
  source.setAttribute('aria-label', label('Source text', 'Texto de origen'))
  proposal.setAttribute('aria-label', label('Result', 'Resultado'))
  generate.textContent = label('Generate', 'Generar')
  let range
  let pending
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
    generate.disabled = busy || !command.value.trim()
    status.textContent = result.error ? messages[result.error] : busy ? messages[phase] : hint
    if (document.activeElement === document.body || document.activeElement === dialog) {
      if (recording) voice.focus()
      else if (!busy) command.focus()
    }
    api.indicate(phase, status.textContent)
  })

  function open() {
    if (button.disabled || document.querySelector('dialog[open], #settings:not([hidden])')) return
    api.assistantOpen(true)
    const { selectionStart: start, selectionEnd: end } = transcript
    range = { start, end, draft: transcript.value }
    source.replaceChildren()
    if (start !== end) source.add(new Option(label('Selected text', 'Texto seleccionado'), 'selection'))
    if (transcript.value) source.add(new Option(label('Entire draft', 'Borrador completo'), 'draft'))
    source.add(new Option(label('New text', 'Texto nuevo'), 'new'))
    status.textContent = hint
    command.value = ''
    generate.disabled = true
    dialog.showModal()
    command.focus()
  }
  command.addEventListener('input', () => { generate.disabled = !command.value.trim() })
  generate.addEventListener('click', async () => {
    const material = source.value === 'selection' ? transcript.value.slice(range.start, range.end)
      : source.value === 'draft' ? transcript.value : ''
    if (material.length > 12000) {
      status.textContent = label('Select up to 12,000 characters.', 'Selecciona hasta 12 000 caracteres.')
      return
    }
    const job = {}
    pending = job
    voice.disabled = command.disabled = source.disabled = generate.disabled = true
    status.textContent = label('Writing locally…', 'Redactando en tu equipo…')
    const reply = await api.assist(command.value.trim(), material).catch(() => ({ error: 'failed' }))
    if (pending !== job) return
    pending = undefined
    voice.disabled = command.disabled = source.disabled = generate.disabled = false
    if (reply.error) {
      status.textContent = reply.error === 'missing'
        ? label('Choose an Ollama model in Settings → Text.', 'Elige un modelo de Ollama en Ajustes → Texto.')
        : label('Check Ollama and retry. Your draft is intact.', 'Revisa Ollama y vuelve a intentar. Tu borrador sigue intacto.')
      return
    }
    voice.hidden = source.hidden = command.hidden = generate.hidden = true
    apply.hidden = apply.disabled = false
    apply.textContent = source.value === 'new' ? label('Append', 'Añadir') : label('Apply', 'Aplicar')
    proposal.value = reply.text
    proposal.hidden = false
    const actions = {
      selection: label('Apply replaces the selected text.', 'Aplicar reemplaza la selección.'),
      draft: label('Apply replaces the entire draft.', 'Aplicar reemplaza el borrador completo.'),
      new: label('Append adds this text at the end.', 'Añadir coloca el texto al final del borrador.')
    }
    status.textContent = actions[source.value]
    proposal.focus()
  })
  proposal.addEventListener('input', () => { apply.disabled = !proposal.value.trim() })
  apply.addEventListener('click', () => {
    if (transcript.value !== range.draft) {
      status.textContent = label('The draft changed. Copy your result before closing.',
        'El borrador cambió. Copia el resultado antes de cerrar.')
      return
    }
    const { start, end, draft } = range
    const text = proposal.value
    if (source.value === 'selection') transcript.setRangeText(text, start, end, 'end')
    else if (source.value === 'draft') transcript.value = text
    else transcript.value += (draft && !draft.endsWith('\n') ? '\n' : '') + text
    close()
    transcript.dispatchEvent(new Event('input'))
    transcript.focus()
    if (source.value !== 'selection') transcript.scrollTop = transcript.scrollHeight
  })
  button.addEventListener('click', open)
  voice.addEventListener('click', recorder.toggle)
  api.onAssistant(() => {
    if (pending || !proposal.hidden) return
    if (!dialog.open) open()
    if (!dialog.open) return
    api.showAssistant()
    recorder.toggle()
  })
  api.onCancel(recorder.cancel)
  function close() {
    recorder.cancel()
    if (busy) return
    dialog.close()
    pending = range = undefined
    apply.hidden = true
    voice.hidden = source.hidden = command.hidden = generate.hidden = false
    command.value = proposal.value = ''
    proposal.hidden = true
    command.disabled = voice.disabled = source.disabled = false
    api.assistantOpen(false)
  }
  discard.addEventListener('click', close)
  dialog.addEventListener('cancel', event => { event.preventDefault(); close() })
  return {
    get open() { return dialog.open },
    configure(values) {
      hint = values.assistantRegistered ? label('Ctrl + Shift + Enter', 'Ctrl + Mayús + Intro')
        : values.assistantShortcut ? label('Shortcut unavailable. Use Speak.', 'Atajo ocupado. Usa Hablar.')
        : label('Voice instruction', 'Instrucción de voz')
      if (values.assistantRegistered) button.setAttribute('aria-keyshortcuts', 'Control+Shift+Enter')
      else button.removeAttribute('aria-keyshortcuts')
      if (!values.textModel) hint = label('First choose a local model in Settings → Text.',
        'Primero elige un modelo local en Ajustes → Texto.')
      button.title = hint
    }
  }
}

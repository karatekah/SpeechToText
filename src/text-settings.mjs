export function createTextSettings(label) {
  const improve = document.querySelector('#improveText')
  const model = document.querySelector('#textModel')
  const refresh = document.querySelector('#refreshModels')
  const status = document.querySelector('#textStatus')
  const instructions = document.querySelector('#instructions')
  const counter = document.querySelector('#instructionsCount')
  let revision = 0

  document.querySelector('#textTab').textContent = label('Text', 'Texto')
  document.querySelector('#improveTitle').textContent = label('Improve text', 'Mejorar texto')
  document.querySelector('#improveHelp').textContent = label(
    'Fix grammar and punctuation and remove filler words.',
    'Corrige la gramática y la puntuación y elimina muletillas.')
  document.querySelector('#textModelLabel').textContent = label('Local Ollama model', 'Modelo local de Ollama')
  refresh.textContent = label('Find models', 'Buscar modelos')
  document.querySelector('#instructionsLabel').textContent = label('Custom instructions', 'Instrucciones personalizadas')
  instructions.placeholder = label('Optional. Keep acronyms in uppercase.', 'Opcional. Mantén las siglas en mayúsculas.')
  function count() {
    counter.textContent = instructions.value.length + ' / ' + instructions.maxLength
  }
  instructions.addEventListener('input', count)
  const hint = label('Start Ollama with a text model on this PC.',
    'Inicia Ollama con un modelo de texto en este equipo.')

  function show(names, selected) {
    model.replaceChildren()
    if (selected && !names.includes(selected)) {
      const saved = new Option(selected, selected)
      saved.disabled = true
      model.add(saved)
    }
    for (const name of names) model.add(new Option(name, name))
    if (selected) model.value = selected
    if (!model.length) model.add(new Option(label('No model', 'Sin modelo'), ''))
    model.disabled = !names.length
  }

  async function search() {
    const current = ++revision
    refresh.disabled = model.disabled = true
    status.textContent = label('Checking Ollama…', 'Buscando en Ollama…')
    const names = await window.dictation.listTextModels().catch(() => null)
    if (current !== revision) return
    const selected = model.value
    show(names || [], selected)
    refresh.disabled = false
    if (!names) status.textContent = label('Start Ollama on this PC and try again.',
      'Inicia Ollama en este equipo y vuelve a buscar.')
    else if (!names.length) status.textContent = label('Download a local text model in Ollama.',
      'Descarga un modelo de texto local en Ollama.')
    else if (selected && !names.includes(selected)) status.textContent = label(
      'Saved model unavailable. Choose another one.', 'Modelo guardado no disponible. Elige otro.')
    else status.textContent = label('Connected to Ollama on this PC.', 'Conectado a Ollama en este equipo.')
  }

  refresh.addEventListener('click', search)
  improve.addEventListener('change', () => {
    if (improve.checked && model.disabled && !refresh.disabled) search()
  })
  model.addEventListener('change', () => { status.textContent = '' })
  return {
    reset(values) {
      revision++
      improve.checked = values.improveText
      instructions.value = values.instructions
      count()
      refresh.disabled = false
      show([], values.textModel)
      status.textContent = values.textModel ? '' : hint
    },
    get enabled() { return improve.checked },
    get instructions() { return instructions.value },
    get model() { return model.value }
  }
}

export function createTextSettings(label) {
  const model = document.querySelector('#textModel')
  const refresh = document.querySelector('#refreshModels')
  const status = document.querySelector('#textStatus')
  let revision = 0

  document.querySelector('#textTab').textContent = label('Text', 'Texto')
  document.querySelector('#textModelLabel').textContent = label('Local Ollama model', 'Modelo local de Ollama')
  refresh.textContent = label('Find models', 'Buscar modelos')
  const hint = label('Start Ollama with a text model on this PC.',
    'Inicia Ollama con un modelo de texto en este equipo.')

  function show(names, selected) {
    model.replaceChildren()
    if (selected && !names.includes(selected)) model.add(new Option(selected, selected))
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
  model.addEventListener('change', () => { status.textContent = '' })
  return {
    reset(values) {
      revision++
      refresh.disabled = false
      show([], values.textModel)
      status.textContent = values.textModel ? '' : hint
    },
    get model() { return model.value }
  }
}

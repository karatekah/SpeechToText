export function createRecognition(label) {
  const list = document.querySelector('#models')
  const template = document.querySelector('#modelRow')
  const status = document.querySelector('#modelStatus')
  const language = document.querySelector('#language')
  const locale = document.documentElement.lang
  const names = new Intl.DisplayNames([locale], { type: 'language' })
  const capitalize = name => name[0].toLocaleUpperCase(locale) + name.slice(1)
  // Chromium's reduced locale data can return the raw codes for Bashkir and Tibetan.
  const labels = {
    auto: label('Auto-detect', 'Automático'),
    ba: label('Bashkir', 'Baskir'),
    bo: label('Tibetan', 'Tibetano')
  }
  const languageName = code => labels[code] || capitalize(names.of(code))
  const descriptions = {
    tiny: label('Faster', 'Más rápido'),
    base: label('Balanced', 'Equilibrado'),
    small: label('Higher accuracy', 'Mayor precisión')
  }
  const messages = {
    installed: label('Model downloaded and verified.', 'Modelo descargado y verificado.'),
    cancelled: label('Download cancelled.', 'Descarga cancelada.'),
    storage: label('Not enough disk space.', 'Espacio en disco insuficiente.'),
    failed: label('Download failed. Check your connection and retry.',
      'Falló la descarga. Revisa la conexión y vuelve a intentarlo.'),
    removed: label('Model removed.', 'Modelo eliminado.'),
    removeFailed: label('Could not remove the model.', 'No se pudo eliminar el modelo.')
  }
  let pending
  let active
  let selected
  let models = []
  document.querySelector('#modelsTitle').textContent = label('Whisper model', 'Modelo de Whisper')
  document.querySelector('#languageLabel').textContent = label('Dictation language', 'Idioma del dictado')

  function setLanguages(codes) {
    const first = ['auto', 'es', 'en']
    const others = codes.filter(code => !first.includes(code))
      .map(code => new Option(languageName(code), code))
      .sort((a, b) => a.text.localeCompare(b.text, locale))
    language.replaceChildren(...first.map(code => new Option(languageName(code), code)), ...others)
  }

  list.addEventListener('change', event => {
    selected = event.target.value
    status.textContent = ''
    render()
  })

  function render() {
    for (const { id, bytes, installed } of models) {
      const name = capitalize(id)
      let row = list.querySelector('[data-model="' + id + '"]')
      if (!row) {
        row = template.content.firstElementChild.cloneNode(true)
        row.dataset.model = id
        row.querySelector('strong').textContent = name
        row.querySelector('progress').setAttribute('aria-label', name)
        row.querySelector('button').addEventListener('click', () => manage(id, name))
        list.append(row)
      }

      const radio = row.querySelector('input')
      radio.value = id
      radio.disabled = !installed
      radio.checked = installed && id === selected
      const protectedModel = installed && (id === active || id === selected)
      const badge = row.querySelector('.inUse')
      badge.textContent = id === active ? label('In use', 'En uso') : label('Selected', 'Seleccionado')
      badge.hidden = !protectedModel
      const downloading = pending?.id === id
      const action = row.querySelector('button')
      action.hidden = protectedModel
      action.disabled = Boolean(pending && !downloading)
      action.textContent = downloading ? label('Stop download', 'Detener descarga')
        : installed ? label('Remove', 'Eliminar') : label('Download', 'Descargar')
      action.setAttribute('aria-label', action.textContent + ' ' + name)
      action.classList.toggle('remove', installed)
      const progress = row.querySelector('progress')
      progress.hidden = !downloading
      const detail = row.querySelector('small')
      if (downloading) {
        pending.progress = progress
        pending.detail = detail
        updateProgress(id, pending.percent)
      } else {
        detail.textContent = descriptions[id] + ' · ' + Math.round(bytes / 1048576) + ' MiB'
      }
    }
  }

  function updateProgress(id, percent) {
    if (id !== pending?.id) return
    pending.percent = percent
    pending.progress.value = percent
    pending.detail.textContent = percent + ' %'
  }
  window.dictation.onProgress(updateProgress)

  async function refresh() {
    try {
      if (!models.length) status.textContent = label('Checking models…', 'Comprobando modelos…')
      models = await window.dictation.listModels()
      status.textContent = ''
      render()
    } catch {
      status.textContent = label('Could not check models.', 'No se pudieron comprobar los modelos.')
    }
  }

  async function manage(id, name) {
    if (pending) {
      if (pending.id === id) window.dictation.cancelDownload(id)
      return
    }
    const model = models.find(item => item.id === id)
    let result
    status.textContent = ''
    try {
      if (model.installed) {
        if (!window.confirm(label('Remove ' + name + ' from this PC?', '¿Eliminar ' + name + ' de este equipo?'))) return
        await window.dictation.removeModel(id)
        result = 'removed'
      } else {
        pending = { id, percent: 0 }
        render()
        result = await window.dictation.installModel(id)
      }
    } catch {
      result = model.installed ? 'removeFailed' : 'failed'
    }
    pending = undefined
    await refresh()
    status.textContent = messages[result]
  }

  return {
    refresh,
    setLanguages,
    summary: values => capitalize(values.model) + ' · ' + languageName(values.language),
    reset(values) {
      active = selected = values.model
      language.value = values.language
      render()
    },
    get language() { return language.value },
    get model() { return selected }
  }
}

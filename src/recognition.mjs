export function createRecognition(label) {
  const list = document.querySelector('#models')
  const template = document.querySelector('#modelRow')
  const status = document.querySelector('#modelStatus')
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
  let models = []
  document.querySelector('#modelsTitle').textContent = label('Whisper models', 'Modelos de Whisper')

  function render() {
    for (const { id, bytes, installed } of models) {
      const name = id[0].toUpperCase() + id.slice(1)
      let row = list.querySelector('[data-model="' + id + '"]')
      if (!row) {
        row = template.content.firstElementChild.cloneNode(true)
        row.dataset.model = id
        row.querySelector('strong').textContent = name
        row.querySelector('.inUse').textContent = label('In use', 'En uso')
        row.querySelector('progress').setAttribute('aria-label', name)
        row.querySelector('button').addEventListener('click', () => manage(id, name))
        list.append(row)
      }

      const current = installed && id === 'base'
      const downloading = pending?.id === id
      row.querySelector('.inUse').hidden = !current
      const action = row.querySelector('button')
      action.hidden = current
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

  return { refresh }
}

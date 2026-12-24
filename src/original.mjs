export function createOriginal(label, transcript, copyText) {
  const open = document.querySelector('#showOriginal')
  const dialog = document.querySelector('#originalDialog')
  const close = document.querySelector('#closeOriginal')
  const text = document.querySelector('#originalText')
  const hint = document.querySelector('#originalHint')
  const restore = document.querySelector('#restoreOriginal')
  const copy = document.querySelector('#copyOriginal')
  const copyLabel = label('Copy original', 'Copiar original')
  let last

  open.textContent = label('View original', 'Ver original')
  document.querySelector('#originalTitle').textContent = label('Original dictation', 'Dictado original')
  close.title = label('Close', 'Cerrar')
  close.setAttribute('aria-label', close.title)
  restore.textContent = label('Restore', 'Restaurar')

  // A manual edit invalidates the range, but the original can still be copied.
  transcript.addEventListener('input', () => {
    if (last) last.edited = true
  })
  function canRestore() {
    return last && !last.edited && transcript.value.slice(last.start) === last.improved
  }
  open.addEventListener('click', () => {
    text.value = last.original
    copy.textContent = copyLabel
    restore.disabled = !canRestore()
    hint.textContent = restore.disabled
      ? label('You edited the draft. Copy the original to keep your changes.',
        'Editaste el borrador. Puedes copiar el original sin perder tus cambios.')
      : label('Restore replaces the last phrase only in SpeechToText.',
        'Restaurar reemplaza la última frase solo en SpeechToText.')
    dialog.showModal()
  })
  close.addEventListener('click', () => dialog.close())
  dialog.addEventListener('close', () => { text.value = '' })
  copy.addEventListener('click', () => copyText(text.value, copy, () => { copy.textContent = copyLabel }))
  restore.addEventListener('click', () => {
    if (!canRestore()) return
    transcript.setRangeText(last.original, last.start, transcript.value.length, 'end')
    last = undefined
    dialog.close()
    open.hidden = true
    transcript.dispatchEvent(new Event('input'))
    transcript.focus()
    transcript.scrollTop = transcript.scrollHeight
  })

  return {
    remember(original, improved) {
      last = original ? { original, improved, start: transcript.value.length - improved.length } : undefined
    },
    setBusy(busy) {
      if (busy && dialog.open) dialog.close()
      open.hidden = busy || !last
    },
    get available() { return !open.hidden }
  }
}

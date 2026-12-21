function createDictation(input, transcribe) {
  let active

  // The first command owns the destination. The stop shortcut must never replace it.
  function start(external) {
    if (active) return
    active = { target: external ? input.capture().catch(() => false) : null }
  }

  function reset() {
    if (active?.target) input.clear()
    active = undefined
  }

  async function finish(samples) {
    const take = active
    const text = await transcribe(samples)
    if (!text || !take?.target) return { text }
    const sent = await take.target && active === take && await input.insert(text).catch(() => false)
    return { text, delivery: sent ? 'sent' : 'manual' }
  }

  return { start, reset, finish }
}

module.exports = { createDictation }

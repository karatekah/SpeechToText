function createDictation(input, transcribe) {
  let active

  // The first command owns the destination and settings until the take ends.
  function start(external, options) {
    if (!active) {
      active = { target: external ? input.capture().catch(() => false) : null, options }
    }
    return active.options
  }

  function reset() {
    if (active?.target) input.clear()
    active = undefined
  }

  async function finish(samples) {
    const take = active
    const text = await transcribe(samples, take?.options)
    if (!text || !take?.target) return { text }
    const sent = await take.target && active === take && await input.insert(text).catch(() => false)
    return { text, delivery: sent ? 'sent' : 'manual' }
  }

  return { start, reset, finish }
}

module.exports = { createDictation }

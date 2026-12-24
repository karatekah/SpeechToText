function createDictation(input, transcribe, improve) {
  let active

  // The first command owns the destination and settings until the take ends.
  function start(external, options) {
    if (!active) {
      active = { target: external ? input.capture().catch(() => false) : null, options }
    }
    return active.options
  }

  function reset() {
    active?.processing?.abort()
    if (active?.target) input.clear()
    active = undefined
  }

  async function finish(samples) {
    const take = active
    const text = await transcribe(samples, take?.options)
    const result = { text }
    if (!text) return result
    if (take?.options?.improveText && active === take) {
      take.processing = new AbortController()
      try {
        const edited = await improve(text, take.options, take.processing.signal)
        if (!edited?.trim()) result.fallback = true
        else if (edited !== text) {
          result.text = edited
          result.original = text
        }
      } catch {
        result.fallback = true
      }
    }
    if (take?.target) {
      const sent = await take.target && active === take && await input.insert(result.text).catch(() => false)
      result.delivery = sent ? 'sent' : 'manual'
    }
    return result
  }

  return { start, reset, finish }
}

module.exports = { createDictation }

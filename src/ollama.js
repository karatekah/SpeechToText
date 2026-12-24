const endpoint = 'http://127.0.0.1:11434/api/'

function localName(name) {
  return typeof name === 'string' && name.length <= 160 &&
    /^(?:[\w-]+\/)?[\w-][\w.-]*(?::[\w-][\w.-]*)?$/.test(name) &&
    !/(?:^|[:-])cloud$/i.test(name)
}

function localModel(model) {
  return model?.details?.format === 'gguf' && !model.remote_model && !model.remote_host
}

function createOllama(request = fetch) {
  async function api(route, body, signal = AbortSignal.timeout(2500)) {
    const response = await request(endpoint + route, {
      method: body ? 'POST' : 'GET',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      redirect: 'error',
      signal
    })
    if (!response.ok) throw new Error('Ollama unavailable')
    return response.json()
  }

  async function list() {
    const { models } = await api('tags')
    if (!Array.isArray(models)) throw new Error('Missing model list')
    const names = models.filter(localModel).map(model => model.name).filter(localName)
    return [...new Set(names)]
  }

  return { list }
}

module.exports = { createOllama, localName }

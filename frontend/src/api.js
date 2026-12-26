export const API_ROOT = 'http://127.0.0.1:8000/api'

export async function readResponse(response) {
  if (response.status === 204) {
    return null
  }

  return response.json().catch(() => ({}))
}

function fieldLabel(key) {
  const words = key.replaceAll('_', ' ')
  return words.charAt(0).toUpperCase() + words.slice(1)
}

export function getErrorMessage(data, fallback) {
  if (typeof data === 'string') {
    return data
  }

  const messages = Object.entries(data || {}).flatMap(([key, value]) => {
    const texts = [value].flat().filter((text) => typeof text === 'string')
    const plain = key === 'detail' || key === 'non_field_errors'
    return texts.map((text) => (plain ? text : `${fieldLabel(key)}: ${text}`))
  })
  return messages.length > 0 ? messages.join(' ') : fallback
}

export function getRequestError(error, fallback = 'Could not connect to the server.') {
  if (error?.name === 'TypeError') {
    return fallback
  }
  return error instanceof Error ? error.message : fallback
}

export function getResults(data) {
  if (Array.isArray(data)) {
    return data
  }
  if (Array.isArray(data?.results)) {
    return data.results
  }
  if (Array.isArray(data?.items)) {
    return data.items
  }
  return []
}

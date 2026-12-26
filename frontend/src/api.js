export const API_ROOT = 'http://127.0.0.1:8000/api'

export async function readResponse(response) {
  if (response.status === 204) {
    return null
  }

  return response.json().catch(() => ({}))
}

export function getErrorMessage(data, fallback) {
  if (typeof data === 'string') {
    return data
  }

  const firstEntry = Object.entries(data || {})[0]
  if (!firstEntry) {
    return fallback
  }

  const [, messages] = firstEntry
  const firstMessage = Array.isArray(messages) ? messages[0] : messages
  return typeof firstMessage === 'string' ? firstMessage : fallback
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

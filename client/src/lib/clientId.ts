const CLIENT_ID_KEY = 'skillgraph-client-id'

/** Stable anonymous guest workspace id in localStorage. */
export function getOrCreateClientId(): string {
  try {
    const existing = localStorage.getItem(CLIENT_ID_KEY)
    if (existing && /^[a-zA-Z0-9_-]{8,64}$/.test(existing)) return existing
    const id = crypto.randomUUID().replace(/-/g, '').slice(0, 24)
    localStorage.setItem(CLIENT_ID_KEY, id)
    return id
  } catch {
    return 'fallback-client'
  }
}
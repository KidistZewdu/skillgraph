const LAST_USER_KEY = 'skillgraph-last-synced-user-id'

export function getLastSyncedUserId(): string | null {
  try {
    return localStorage.getItem(LAST_USER_KEY)
  } catch {
    return null
  }
}

export function setLastSyncedUserId(userId: string | null): void {
  try {
    if (!userId) localStorage.removeItem(LAST_USER_KEY)
    else localStorage.setItem(LAST_USER_KEY, userId)
  } catch {
    // ignore
  }
}

/** True when browser cache belongs to a different signed-in user (do not merge). */
export function isAccountSwitch(targetUserId: string): boolean {
  const last = getLastSyncedUserId()
  return Boolean(last && last !== targetUserId)
}

/**
 * Merge guest/local data into an account only for first registration or the same user re-opening the app.
 */
export function shouldMergeLocalOnAuth(targetUserId: string): boolean {
  const last = getLastSyncedUserId()
  if (!last) return true
  return last === targetUserId
}
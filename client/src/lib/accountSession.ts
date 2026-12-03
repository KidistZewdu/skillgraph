export const LAST_USER_KEY = 'skillgraph-last-synced-user-id'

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

/** Only an explicitly owned cache may restore changes to a returning account. */
export function shouldMergeLocalOnAuth(
  targetUserId: string,
  cacheOwnerUserId?: string | null,
): boolean {
  if (cacheOwnerUserId !== targetUserId) return false
  const last = getLastSyncedUserId()
  return !last || last === targetUserId
}

/** undefined means inspect the cache before session discovery; null means guest. */
export function canUseCache(
  cacheOwnerUserId: string | null | undefined,
  actingUserId: string | null | undefined,
): boolean {
  return actingUserId === undefined || (cacheOwnerUserId ?? null) === actingUserId
}

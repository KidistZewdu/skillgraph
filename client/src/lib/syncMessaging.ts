import type { SyncStatus } from '../context/AppContext'
import type { AuthUser } from './api'

/** Where edits go and how sync is behaving — for banners, profile, and settings. */
export function describeAccountSync(user: AuthUser | null, syncStatus: SyncStatus): string {
  switch (syncStatus) {
    case 'syncing':
      return user
        ? 'Saving to your account workspace (SQLite)…'
        : 'Saving to your guest workspace (SQLite)…'
    case 'offline':
      return user
        ? 'Offline — the browser keeps your last copy; reconnect to sync back to your account.'
        : 'Offline — the browser keeps your last copy; reconnect to sync the guest workspace.'
    case 'synced':
      return user
        ? 'Signed in — changes save to your account and are mirrored in the browser cache.'
        : 'Guest mode — changes save to your guest SQLite workspace; register to attach them to an account.'
    case 'idle':
    default:
      return user
        ? 'Signed in — edits persist to your account workspace.'
        : 'Guest mode — edits persist to this device’s guest workspace until you register or sign in.'
  }
}

export function syncStatusLabel(user: AuthUser | null, syncStatus: SyncStatus): string {
  switch (syncStatus) {
    case 'synced':
      return user ? 'Synced · your account' : 'Synced · guest workspace'
    case 'syncing':
      return 'Syncing…'
    case 'offline':
      return 'Offline · browser cache'
    default:
      return 'Ready'
  }
}

export function defaultExampleContentNotice(user: AuthUser | null, syncStatus: SyncStatus): string {
  return `Curated careers, project briefs, and similar items are clearly labelled as examples. ${describeAccountSync(user, syncStatus)}`
}
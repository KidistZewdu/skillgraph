import { DEFAULT_STATE } from '../defaults.js'
import { mergePersistedState } from '../lib/mergeState.js'
import { loadState, saveState } from './stateRepository.js'
import type { SqliteDb } from '../db/types.js'
import type { AppPersistedState } from '../types/state.js'

/**
 * Attach anonymous / browser progress to a user account without losing data.
 * Merges: existing user workspace + anonymous SQLite workspace + optional local payload.
 */
export function migrateProgressToUser(
  db: SqliteDb,
  userId: string,
  options: {
    anonymousClientId?: string
    localState?: AppPersistedState
  },
): AppPersistedState {
  const userExisting = loadState(db, userId)
  const anonExisting = options.anonymousClientId
    ? loadState(db, options.anonymousClientId)
    : null

  let merged: AppPersistedState | null = userExisting?.state ?? null
  if (anonExisting?.state) {
    merged = mergePersistedState(merged, anonExisting.state)
  }
  if (options.localState) {
    merged = mergePersistedState(merged, options.localState)
  }

  const finalState = merged ?? structuredClone(DEFAULT_STATE)
  saveState(db, userId, finalState)
  return finalState
}
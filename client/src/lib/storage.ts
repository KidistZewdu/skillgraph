import { DEFAULT_CAREER_CHECKLISTS } from '../data/careers'
import { SAMPLE_PROFILE } from '../data/sampleProfile'
import type { AppPersistedState, CareerId } from '../types'
import { canUseCache } from './accountSession'

const STORAGE_KEY = 'skillgraph-m1-state'
const STORAGE_VERSION = 2

interface StoredEnvelope {
  version: number
  state: AppPersistedState
  updatedAt?: string
  /** User id when cache was saved from an authenticated session */
  ownerUserId?: string | null
}

export interface LocalPersisted {
  state: AppPersistedState
  updatedAt: string
  fromLocalStorage: boolean
  ownerUserId?: string | null
}

export const DEFAULT_STATE: AppPersistedState = {
  profile: { ...SAMPLE_PROFILE },
  userSkills: ['javascript', 'html-css', 'git', 'react'],
  targetCareer: 'full-stack-developer',
  careerChecklistOverrides: {},
  completedTaskIds: [],
  earnedCertificateIds: ['cert-2'],
  theme: 'system',
  sidebarCollapsed: false,
  projectTracking: {},
  personalCertificates: [],
}

function readEnvelope(raw: unknown): LocalPersisted | null {
  if (!raw || typeof raw !== 'object') return null
  const envelope = raw as Partial<StoredEnvelope>
  if (!envelope.state) return null
  if (envelope.version !== 1 && envelope.version !== STORAGE_VERSION) return null
  return {
    state: { ...DEFAULT_STATE, ...envelope.state },
    updatedAt: envelope.updatedAt ?? new Date(0).toISOString(),
    fromLocalStorage: true,
    ownerUserId: envelope.ownerUserId ?? null,
  }
}

export function loadState(): AppPersistedState {
  return loadPersisted().state
}

export function loadPersisted(actingUserId?: string | null): LocalPersisted {
  try {
    const json = localStorage.getItem(STORAGE_KEY)
    if (!json) {
      return {
        state: { ...DEFAULT_STATE },
        updatedAt: new Date(0).toISOString(),
        fromLocalStorage: false,
      }
    }
    const parsed = JSON.parse(json) as unknown
    const envelope = readEnvelope(parsed)
    if (envelope) {
      const raw = parsed as Partial<StoredEnvelope>
      if (!canUseCache(raw.ownerUserId, actingUserId)) {
        return {
          state: { ...DEFAULT_STATE },
          updatedAt: new Date(0).toISOString(),
          fromLocalStorage: false,
        }
      }
      return envelope
    }
    return {
      state: { ...DEFAULT_STATE },
      updatedAt: new Date(0).toISOString(),
      fromLocalStorage: false,
    }
  } catch {
    return {
      state: { ...DEFAULT_STATE },
      updatedAt: new Date(0).toISOString(),
      fromLocalStorage: false,
    }
  }
}

export function saveState(
  state: AppPersistedState,
  updatedAt?: string,
  ownerUserId?: string | null,
): void {
  try {
    const envelope: StoredEnvelope = {
      version: STORAGE_VERSION,
      state,
      updatedAt: updatedAt ?? new Date().toISOString(),
      ownerUserId: ownerUserId ?? null,
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(envelope))
  } catch {
    // Quota or privacy mode — UI continues without persistence
  }
}

export function hasBrowserProgress(state: AppPersistedState): boolean {
  return (
    state.userSkills.length !== DEFAULT_STATE.userSkills.length ||
    state.completedTaskIds.length > 0 ||
    Object.keys(state.careerChecklistOverrides).length > 0 ||
    state.profile.name !== DEFAULT_STATE.profile.name ||
    state.profile.email !== DEFAULT_STATE.profile.email ||
    state.earnedCertificateIds.length !== DEFAULT_STATE.earnedCertificateIds.length ||
    Object.keys(state.projectTracking ?? {}).length > 0 ||
  (state.personalCertificates?.length ?? 0) > 0
  )
}

export function getCareerChecklist(
  careerId: CareerId,
  overrides: Partial<Record<CareerId, string[]>>,
): string[] {
  return overrides[careerId] ?? DEFAULT_CAREER_CHECKLISTS[careerId] ?? []
}

export function clearStoredState(): void {
  localStorage.removeItem(STORAGE_KEY)
}

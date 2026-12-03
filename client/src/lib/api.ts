import type { AppPersistedState } from '../types'

const API_BASE = (import.meta.env?.VITE_API_URL as string | undefined) ?? ''

export interface AuthUser {
  id: string
  email: string
  displayName: string
}

export interface StateResponse {
  state: AppPersistedState
  updatedAt: string
  merged?: boolean
  hadServerData?: boolean
}

const jsonHeaders = { 'Content-Type': 'application/json' }

const fetchOpts: RequestInit = {
  credentials: 'include',
}

export class AccountSessionError extends Error {}

async function parseJson<T>(res: Response, accountRequest = false): Promise<T> {
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string; code?: string }
    if (accountRequest && (res.status === 401 || body.code === 'ACCOUNT_CHANGED' || body.code === 'ACCOUNT_CONTEXT_REQUIRED')) {
      throw new AccountSessionError(body.error ?? 'The signed-in account changed.')
    }
    throw new Error(body.error ?? `API error ${res.status}`)
  }
  return res.json() as Promise<T>
}

export async function fetchAuthMe(): Promise<{ user: AuthUser | null }> {
  const res = await fetch(`${API_BASE}/api/v1/auth/me`, fetchOpts)
  return parseJson<{ user: AuthUser | null }>(res)
}

export async function registerAccount(payload: {
  email: string
  password: string
  displayName?: string
  anonymousClientId: string
  localState: AppPersistedState
}): Promise<{ user: AuthUser; state: StateResponse | null }> {
  const res = await fetch(`${API_BASE}/api/v1/auth/register`, {
    ...fetchOpts,
    method: 'POST',
    headers: jsonHeaders,
    body: JSON.stringify(payload),
  })
  return parseJson(res)
}

export async function loginAccount(payload: {
  email: string
  password: string
  anonymousClientId?: string
  localState?: AppPersistedState
}): Promise<{ user: AuthUser; state: StateResponse | null }> {
  const res = await fetch(`${API_BASE}/api/v1/auth/login`, {
    ...fetchOpts,
    method: 'POST',
    headers: jsonHeaders,
    body: JSON.stringify(payload),
  })
  return parseJson(res)
}

export async function logoutAccount(): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/auth/logout`, {
    ...fetchOpts,
    method: 'POST',
  })
  if (!res.ok) throw new Error('Logout failed')
}

export async function fetchMyState(userId: string): Promise<StateResponse | null> {
  const res = await fetch(`${API_BASE}/api/v1/auth/me/state`, {
    ...fetchOpts,
    headers: { 'X-SkillGraph-User-Id': userId },
  })
  if (res.status === 404) return null
  return parseJson<StateResponse>(res, true)
}

export async function putMyState(state: AppPersistedState, userId: string): Promise<StateResponse> {
  const res = await fetch(`${API_BASE}/api/v1/auth/me/state`, {
    ...fetchOpts,
    method: 'PUT',
    headers: { ...jsonHeaders, 'X-SkillGraph-User-Id': userId },
    body: JSON.stringify(state),
  })
  return parseJson<StateResponse>(res, true)
}

export async function migrateMyState(state: AppPersistedState, userId: string): Promise<StateResponse> {
  const res = await fetch(`${API_BASE}/api/v1/auth/me/migrate`, {
    ...fetchOpts,
    method: 'POST',
    headers: { ...jsonHeaders, 'X-SkillGraph-User-Id': userId },
    body: JSON.stringify({ state }),
  })
  return parseJson<StateResponse>(res, true)
}

export async function fetchWorkspaceState(clientId: string): Promise<StateResponse | null> {
  const res = await fetch(`${API_BASE}/api/v1/workspaces/${clientId}/state`, fetchOpts)
  if (res.status === 404) return null
  return parseJson<StateResponse>(res)
}

export async function putWorkspaceState(
  clientId: string,
  state: AppPersistedState,
): Promise<StateResponse> {
  const res = await fetch(`${API_BASE}/api/v1/workspaces/${clientId}/state`, {
    ...fetchOpts,
    method: 'PUT',
    headers: jsonHeaders,
    body: JSON.stringify(state),
  })
  return parseJson<StateResponse>(res)
}

export async function migrateWorkspaceState(
  clientId: string,
  state: AppPersistedState,
): Promise<StateResponse> {
  const res = await fetch(`${API_BASE}/api/v1/workspaces/${clientId}/migrate`, {
    ...fetchOpts,
    method: 'POST',
    headers: jsonHeaders,
    body: JSON.stringify({ state }),
  })
  return parseJson<StateResponse>(res)
}

export async function checkApiHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/api/health`, fetchOpts)
    return res.ok
  } catch {
    return false
  }
}

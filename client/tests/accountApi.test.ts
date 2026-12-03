import assert from 'node:assert/strict'
import { afterEach, describe, it } from 'node:test'
import {
  AccountSessionError,
  fetchMyState,
  loginAccount,
  migrateMyState,
  putMyState,
} from '../src/lib/api.ts'
import type { AppPersistedState } from '../src/types/index.ts'

const originalFetch = globalThis.fetch
afterEach(() => { globalThis.fetch = originalFetch })

describe('account API ownership', () => {
  it('sends the captured account identity with reads, saves, and migration requests', async () => {
    const requests: RequestInit[] = []
    globalThis.fetch = async (_input, init) => {
      requests.push(init ?? {})
      return Response.json({ state: {}, updatedAt: '2026-12-03T00:00:00Z' })
    }
    const state = { profile: { name: 'Temporary account A' } } as AppPersistedState
    await fetchMyState('account-a')
    await putMyState(state, 'account-a')
    await migrateMyState(state, 'account-a')
    assert.equal(requests.length, 3)
    for (const request of requests) {
      assert.equal(new Headers(request.headers).get('X-SkillGraph-User-Id'), 'account-a')
      assert.equal(request.credentials, 'include')
    }
    assert.deepEqual(JSON.parse(String(requests[1].body)), state)
  })

  it('recognizes a changed browser session instead of treating it as an offline save', async () => {
    globalThis.fetch = async () => Response.json(
      { code: 'ACCOUNT_CHANGED', error: 'Account changed' }, { status: 409 },
    )
    await assert.rejects(fetchMyState('account-a'), AccountSessionError)
    await assert.rejects(putMyState({} as AppPersistedState, 'account-a'), AccountSessionError)
  })

  it('recognizes missing write context and expired sessions', async () => {
    globalThis.fetch = async () => Response.json(
      { code: 'ACCOUNT_CONTEXT_REQUIRED' }, { status: 428 },
    )
    await assert.rejects(putMyState({} as AppPersistedState, 'account-a'), AccountSessionError)
    globalThis.fetch = async () => Response.json({ error: 'Authentication required' }, { status: 401 })
    await assert.rejects(fetchMyState('account-a'), AccountSessionError)
  })

  it('keeps invalid login credentials as a normal form error', async () => {
    globalThis.fetch = async () => Response.json({ error: 'Invalid email or password' }, { status: 401 })
    await assert.rejects(loginAccount({ email: 'temporary@example.com', password: 'wrong-password' }),
      (error: Error) => error.message === 'Invalid email or password' && !(error instanceof AccountSessionError))
  })
})

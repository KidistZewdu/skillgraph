import assert from 'node:assert/strict'
import { after, beforeEach, describe, it } from 'node:test'
import {
  canUseCache,
  getLastSyncedUserId,
  isAccountSwitch,
  setLastSyncedUserId,
  shouldMergeLocalOnAuth,
} from '../src/lib/accountSession.ts'

const originalStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')

after(() => {
  if (originalStorage) Object.defineProperty(globalThis, 'localStorage', originalStorage)
  else Reflect.deleteProperty(globalThis, 'localStorage')
})

describe('accountSession cache rules', () => {
  beforeEach(() => {
    const values = new Map<string, string>()
    const storage: Storage = {
      get length() { return values.size },
      clear() { values.clear() },
      getItem(key) { return values.get(String(key)) ?? null },
      key(index) { return [...values.keys()][index] ?? null },
      removeItem(key) { values.delete(String(key)) },
      setItem(key, value) { values.set(String(key), String(value)) },
    }
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: storage,
    })
  })

  it('detects account switch when last synced user differs', () => {
    setLastSyncedUserId('user-a')
    assert.equal(isAccountSwitch('user-b'), true)
    assert.equal(shouldMergeLocalOnAuth('user-b', 'user-a'), false)
  })

  it('allows merge for same returning user', () => {
    setLastSyncedUserId('user-a')
    assert.equal(isAccountSwitch('user-a'), false)
    assert.equal(shouldMergeLocalOnAuth('user-a', 'user-a'), true)
  })

  it('does not merge the guest profile into an existing account after logout', () => {
    setLastSyncedUserId('user-a')
    setLastSyncedUserId(null)
    assert.equal(getLastSyncedUserId(), null)
    assert.equal(shouldMergeLocalOnAuth('user-a', null), false)
    assert.equal(shouldMergeLocalOnAuth('user-a'), false)
    assert.equal(canUseCache(null, 'user-a'), false)
  })

  it('allows only the same account to recover its explicitly owned cache', () => {
    assert.equal(shouldMergeLocalOnAuth('user-a', 'user-a'), true)
    assert.equal(canUseCache('user-a', 'user-a'), true)
    assert.equal(canUseCache('user-a', 'user-b'), false)
  })

  it('keeps signed-in caches out of the guest workspace', () => {
    assert.equal(canUseCache('user-a', null), false)
    assert.equal(canUseCache(null, null), true)
    assert.equal(canUseCache(undefined, null), true)
  })

  it('allows reading cache metadata before the session is discovered', () => {
    assert.equal(canUseCache('user-a', undefined), true)
  })
})

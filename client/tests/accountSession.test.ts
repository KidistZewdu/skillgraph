import assert from 'node:assert/strict'
import { after, beforeEach, describe, it } from 'node:test'
import {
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
    assert.equal(shouldMergeLocalOnAuth('user-b'), false)
  })

  it('allows merge for same returning user', () => {
    setLastSyncedUserId('user-a')
    assert.equal(isAccountSwitch('user-a'), false)
    assert.equal(shouldMergeLocalOnAuth('user-a'), true)
  })

  it('allows merge when no prior synced user (guest onboarding)', () => {
    assert.equal(getLastSyncedUserId(), null)
    assert.equal(shouldMergeLocalOnAuth('user-new'), true)
  })
})

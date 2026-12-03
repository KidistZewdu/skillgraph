import { describe, expect, it } from 'vitest'
import { mergePersonalCertificates } from '../src/lib/mergePersonalCertificates.js'

describe('mergePersonalCertificates', () => {
  it('merges by id and keeps newer updatedAt', () => {
    const server = [
      {
        id: 'a',
        name: 'Old name',
        issuer: 'X',
        issuedAt: '2024-01-01',
        credentialUrl: '',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    ]
    const local = [
      {
        id: 'a',
        name: 'New name',
        issuer: 'X',
        issuedAt: '2024-01-01',
        credentialUrl: 'https://link',
        updatedAt: '2026-06-01T00:00:00.000Z',
      },
      {
        id: 'b',
        name: 'Only local',
        issuer: 'Y',
        issuedAt: '2025-01-01',
        credentialUrl: '',
        updatedAt: '2026-06-01T00:00:00.000Z',
      },
    ]
    const merged = mergePersonalCertificates(server, local)
    expect(merged).toHaveLength(2)
    const a = merged.find((c) => c.id === 'a')
    expect(a?.name).toBe('New name')
    expect(a?.credentialUrl).toBe('https://link')
  })
})
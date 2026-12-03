import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import { openDatabase } from '../src/db/connection.js'
import { DEFAULT_STATE } from '../src/defaults.js'
import {
  buildSkillgraphBackup,
  parseSkillgraphBackup,
  summarizeBackup,
} from '../src/lib/stateBackup.js'

const clientId = 'backup-import-12345678'

const tempCert = {
  id: 'pc-backup-test-001',
  name: 'Temp Backup Cert',
  issuer: 'Test Issuer',
  issuedAt: '2025-01-15',
  credentialUrl: 'https://example.com/cred',
  updatedAt: '2026-12-01T10:00:00.000Z',
}

const tempProject = {
  projectId: 'proj-7',
  status: 'completed' as const,
  notes: 'Backup project notes',
  githubUrl: 'https://github.com/example/backup',
  demoUrl: '',
  updatedAt: '2026-12-01T10:00:00.000Z',
}

describe('stateBackup validation', () => {
  it('accepts wrapped backup with personal certificates and project tracking', () => {
    const state = {
      ...DEFAULT_STATE,
      profile: { ...DEFAULT_STATE.profile, name: 'Backup User' },
      personalCertificates: [tempCert],
      projectTracking: { 'proj-7': tempProject },
      completedTaskIds: ['task-fs-2'],
    }
    const file = buildSkillgraphBackup(state)
    const parsed = parseSkillgraphBackup(file)
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) return
    const summary = summarizeBackup(parsed.state)
    expect(summary.profileName).toBe('Backup User')
    expect(summary.personalCertificates).toBe(1)
    expect(summary.projectTrackingEntries).toBe(1)
    expect(summary.completedTasks).toBe(1)
  })

  it('rejects invalid certificate rows without applying data', () => {
    const bad = buildSkillgraphBackup({
      ...DEFAULT_STATE,
      personalCertificates: [
        {
          ...tempCert,
          name: '',
        },
      ],
    })
    const parsed = parseSkillgraphBackup(bad)
    expect(parsed.ok).toBe(false)
    if (parsed.ok) return
    expect(parsed.error).toContain('validation')
    expect(parsed.details?.some((d) => d.includes('name'))).toBe(true)
  })

  it('rejects malformed JSON shapes', () => {
    expect(parseSkillgraphBackup(null).ok).toBe(false)
    expect(parseSkillgraphBackup({ foo: 1 }).ok).toBe(false)
    expect(parseSkillgraphBackup({ version: 99, state: DEFAULT_STATE }).ok).toBe(false)
  })
})

describe('stateBackup import sync (API)', () => {
  const db = openDatabase(':memory:')
  const app = createApp(db)

  it('keeps existing workspace when imported state fails server validation', async () => {
    const baseline = {
      ...DEFAULT_STATE,
      profile: { ...DEFAULT_STATE.profile, name: 'Keep Me Original' },
      personalCertificates: [tempCert],
    }
    await request(app).put(`/api/v1/workspaces/${clientId}/state`).send(baseline)

    const badPut = await request(app)
      .put(`/api/v1/workspaces/${clientId}/state`)
      .send({
        ...baseline,
        profile: { ...baseline.profile, email: 'not-an-email' },
      })
    expect(badPut.status).toBe(400)

    const get = await request(app).get(`/api/v1/workspaces/${clientId}/state`)
    expect(get.body.state.profile.name).toBe('Keep Me Original')
    expect(get.body.state.personalCertificates).toHaveLength(1)
  })

  it('round-trips valid backup after refresh', async () => {
    const state = {
      ...DEFAULT_STATE,
      profile: { ...DEFAULT_STATE.profile, name: 'Round Trip' },
      projectTracking: { 'proj-7': tempProject },
      personalCertificates: [tempCert],
    }
    const parsed = parseSkillgraphBackup(buildSkillgraphBackup(state))
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) return

    const roundTripId = 'backup-round-12345678'
    const put = await request(app).put(`/api/v1/workspaces/${roundTripId}/state`).send(parsed.state)
    expect(put.status).toBe(200)
    const get = await request(app).get(`/api/v1/workspaces/${roundTripId}/state`)
    expect(get.body.state.projectTracking['proj-7'].notes).toBe('Backup project notes')
    expect(get.body.state.personalCertificates[0].name).toBe('Temp Backup Cert')
  })
})
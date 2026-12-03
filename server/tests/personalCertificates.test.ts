import request from 'supertest'
import { describe, expect, it, beforeEach } from 'vitest'
import { createApp } from '../src/app.js'
import { openDatabase } from '../src/db/connection.js'
import { DEFAULT_STATE } from '../src/defaults.js'

const clientId = 'personal-certs-12345678'

const sampleCert = {
  id: 'pc-aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
  name: 'CompTIA Security+',
  issuer: 'CompTIA',
  issuedAt: '2025-08-15',
  credentialUrl: 'https://example.com/verify/sec-plus',
  updatedAt: '2026-12-01T12:00:00.000Z',
}

describe('personal certificates persistence', () => {
  const db = openDatabase(':memory:')
  const app = createApp(db)

  beforeEach(() => {
    db.exec('DELETE FROM personal_certificates')
    db.exec('DELETE FROM project_tracking')
    db.exec('DELETE FROM earned_certificates')
    db.exec('DELETE FROM completed_tasks')
    db.exec('DELETE FROM career_checklist_skills')
    db.exec('DELETE FROM user_skills')
    db.exec('DELETE FROM user_preferences')
    db.exec('DELETE FROM profiles')
    db.exec('DELETE FROM workspaces')
    db.exec('DELETE FROM sessions')
    db.exec('DELETE FROM users')
  })

  it('saves and reloads personal certificates (refresh)', async () => {
    const payload = {
      ...DEFAULT_STATE,
      profile: { ...DEFAULT_STATE.profile, name: 'Cert Tester' },
      completedTaskIds: ['task-fs-1'],
      personalCertificates: [sampleCert],
    }

    const put = await request(app).put(`/api/v1/workspaces/${clientId}/state`).send(payload)
    expect(put.status).toBe(200)

    const get = await request(app).get(`/api/v1/workspaces/${clientId}/state`)
    expect(get.status).toBe(200)
    expect(get.body.state.completedTaskIds).toEqual(['task-fs-1'])
    expect(get.body.state.profile.name).toBe('Cert Tester')
    expect(get.body.state.personalCertificates).toHaveLength(1)
    expect(get.body.state.personalCertificates[0]).toMatchObject({
      name: 'CompTIA Security+',
      issuer: 'CompTIA',
      issuedAt: '2025-08-15',
      credentialUrl: 'https://example.com/verify/sec-plus',
    })

    const edited = {
      ...get.body.state,
      personalCertificates: [
        {
          ...sampleCert,
          name: 'CompTIA Security+ (renewed)',
          updatedAt: new Date().toISOString(),
        },
      ],
    }
    await request(app).put(`/api/v1/workspaces/${clientId}/state`).send(edited)
    const again = await request(app).get(`/api/v1/workspaces/${clientId}/state`)
    expect(again.body.state.personalCertificates[0].name).toBe('CompTIA Security+ (renewed)')
  })

  it('isolates personal certificates between authenticated users', async () => {
    const a1 = request.agent(app)
    const reg1 = await a1.post('/api/v1/auth/register').send({
      email: 'cert-user1@example.com',
      password: 'password11',
    })
    await a1.put('/api/v1/auth/me/state').set('X-SkillGraph-User-Id', reg1.body.user.id).send({
      ...DEFAULT_STATE,
      personalCertificates: [
        {
          ...sampleCert,
          id: 'pc-user1-only',
          name: 'User 1 AWS Cert',
        },
      ],
    })

    const a2 = request.agent(app)
    const reg2 = await a2.post('/api/v1/auth/register').send({
      email: 'cert-user2@example.com',
      password: 'password22',
    })
    await a2.put('/api/v1/auth/me/state').set('X-SkillGraph-User-Id', reg2.body.user.id).send({
      ...DEFAULT_STATE,
      personalCertificates: [
        {
          ...sampleCert,
          id: 'pc-user2-only',
          name: 'User 2 Azure Cert',
          issuer: 'Microsoft',
        },
      ],
    })

    const u1 = await a1.get('/api/v1/auth/me/state')
    const u2 = await a2.get('/api/v1/auth/me/state')
    expect(u1.body.state.personalCertificates).toHaveLength(1)
    expect(u1.body.state.personalCertificates[0].name).toBe('User 1 AWS Cert')
    expect(u2.body.state.personalCertificates[0].name).toBe('User 2 Azure Cert')
    expect(u2.body.state.personalCertificates.some((c: { id: string }) => c.id === 'pc-user1-only')).toBe(
      false,
    )
  })
})

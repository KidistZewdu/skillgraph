import request from 'supertest'
import { describe, expect, it, beforeEach } from 'vitest'
import { createApp } from '../src/app.js'
import { openDatabase } from '../src/db/connection.js'
import { DEFAULT_STATE } from '../src/defaults.js'

const clientId = 'tracking-test-12345678'

describe('project tracking persistence', () => {
  const db = openDatabase(':memory:')
  const app = createApp(db)

  beforeEach(() => {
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

  it('saves status, notes, and links per workspace', async () => {
    const payload = {
      ...DEFAULT_STATE,
      completedTaskIds: ['task-fs-1'],
      projectTracking: {
        'proj-3': {
          projectId: 'proj-3',
          status: 'in_progress' as const,
          notes: 'Auth module done, deploying next',
          githubUrl: 'https://github.com/example/wiki',
          demoUrl: 'https://example.com/demo',
          updatedAt: '2026-12-01T10:00:00.000Z',
        },
      },
    }

    const put = await request(app).put(`/api/v1/workspaces/${clientId}/state`).send(payload)
    expect(put.status).toBe(200)

    const get = await request(app).get(`/api/v1/workspaces/${clientId}/state`)
    expect(get.body.state.completedTaskIds).toEqual(['task-fs-1'])
    expect(get.body.state.projectTracking['proj-3']).toMatchObject({
      status: 'in_progress',
      notes: 'Auth module done, deploying next',
      githubUrl: 'https://github.com/example/wiki',
    })
  })

  it('isolates project tracking between authenticated users', async () => {
    const a1 = request.agent(app)
    const reg1 = await a1.post('/api/v1/auth/register').send({
      email: 'proj-user1@example.com',
      password: 'password11',
    })
    await a1.put('/api/v1/auth/me/state').set('X-SkillGraph-User-Id', reg1.body.user.id).send({
      ...DEFAULT_STATE,
      projectTracking: {
        'proj-1': {
          projectId: 'proj-1',
          status: 'completed',
          notes: 'User 1',
          githubUrl: '',
          demoUrl: '',
          updatedAt: new Date().toISOString(),
        },
      },
    })

    const a2 = request.agent(app)
    const reg2 = await a2.post('/api/v1/auth/register').send({
      email: 'proj-user2@example.com',
      password: 'password22',
    })
    await a2.put('/api/v1/auth/me/state').set('X-SkillGraph-User-Id', reg2.body.user.id).send({
      ...DEFAULT_STATE,
      projectTracking: {
        'proj-2': {
          projectId: 'proj-2',
          status: 'not_started',
          notes: 'User 2',
          githubUrl: '',
          demoUrl: '',
          updatedAt: new Date().toISOString(),
        },
      },
    })

    const u1 = await a1.get('/api/v1/auth/me/state')
    const u2 = await a2.get('/api/v1/auth/me/state')
    expect(u1.body.state.projectTracking['proj-1']?.status).toBe('completed')
    expect(u1.body.state.projectTracking['proj-2']).toBeUndefined()
    expect(u2.body.state.projectTracking['proj-2']?.notes).toBe('User 2')
    expect(u2.body.state.projectTracking['proj-1']).toBeUndefined()
  })
})

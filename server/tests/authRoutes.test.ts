import request from 'supertest'
import { describe, expect, it, beforeEach } from 'vitest'
import { createApp } from '../src/app.js'
import { openDatabase } from '../src/db/connection.js'
import { DEFAULT_STATE } from '../src/defaults.js'

const clientId = 'browser-abc-12345678'

describe('auth API', () => {
  let db = openDatabase(':memory:')
  let app = createApp(db)

  beforeEach(() => {
    db = openDatabase(':memory:')
    app = createApp(db)
    db.exec('DELETE FROM sessions')
    db.exec('DELETE FROM users')
    db.exec('DELETE FROM earned_certificates')
    db.exec('DELETE FROM completed_tasks')
    db.exec('DELETE FROM career_checklist_skills')
    db.exec('DELETE FROM user_skills')
    db.exec('DELETE FROM user_preferences')
    db.exec('DELETE FROM profiles')
    db.exec('DELETE FROM project_tracking')
    db.exec('DELETE FROM workspaces')
  })

  it('registers, keeps anonymous progress, and returns session cookie', async () => {
    await request(app).put(`/api/v1/workspaces/${clientId}/state`).send({
      ...DEFAULT_STATE,
      userSkills: ['python', 'docker'],
      completedTaskIds: ['task-be-1'],
    })

    const a = request.agent(app)
    const register = await a.post('/api/v1/auth/register').send({
      email: 'alex@example.com',
      password: 'securepass1',
      displayName: 'Alex',
      anonymousClientId: clientId,
      localState: {
        ...DEFAULT_STATE,
        userSkills: ['react', 'python'],
        completedTaskIds: ['task-fe-1'],
      },
    })

    expect(register.status).toBe(201)
    expect(register.headers['set-cookie']).toBeDefined()
    expect(register.body.state.state.userSkills.sort()).toEqual(['docker', 'python', 'react'].sort())
    expect(register.body.state.state.completedTaskIds.sort()).toEqual(
      ['task-be-1', 'task-fe-1'].sort(),
    )

    const me = await a.get('/api/v1/auth/me/state')
    expect(me.status).toBe(200)
    expect(me.body.state.userSkills).toEqual(register.body.state.state.userSkills)
  })

  it('isolates workspace data between users', async () => {
    const a1 = request.agent(app)
    const reg1 = await a1.post('/api/v1/auth/register').send({
      email: 'user1@example.com',
      password: 'password11',
    })
    await a1.put('/api/v1/auth/me/state').set('X-SkillGraph-User-Id', reg1.body.user.id).send({
      ...DEFAULT_STATE,
      userSkills: ['react'],
    })

    const a2 = request.agent(app)
    const reg2 = await a2.post('/api/v1/auth/register').send({
      email: 'user2@example.com',
      password: 'password22',
    })
    await a2.put('/api/v1/auth/me/state').set('X-SkillGraph-User-Id', reg2.body.user.id).send({
      ...DEFAULT_STATE,
      userSkills: ['java'],
    })

    const u1 = await a1.get('/api/v1/auth/me/state')
    const u2 = await a2.get('/api/v1/auth/me/state')
    expect(u1.body.state.userSkills).toEqual(['react'])
    expect(u2.body.state.userSkills).toEqual(['java'])
  })

  it('rejects unauthenticated access to /me/state', async () => {
    const res = await request(app).get('/api/v1/auth/me/state')
    expect(res.status).toBe(401)
  })
})

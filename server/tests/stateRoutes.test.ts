import request from 'supertest'
import { describe, expect, it, beforeEach } from 'vitest'
import { createApp } from '../src/app.js'
import { openDatabase } from '../src/db/connection.js'
import { DEFAULT_STATE } from '../src/defaults.js'

const clientId = 'test-client-12345678'

describe('state API', () => {
  const db = openDatabase(':memory:')
  const app = createApp(db)

  beforeEach(() => {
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

  it('returns health', async () => {
    const res = await request(app).get('/api/health')
    expect(res.status).toBe(200)
    expect(res.body.ok).toBe(true)
  })

  it('saves and loads profile, skills, checklists, and tasks', async () => {
    const payload = {
      ...DEFAULT_STATE,
      profile: { ...DEFAULT_STATE.profile, name: 'Jordan Lee' },
      userSkills: ['react', 'sql'],
      careerChecklistOverrides: { 'backend-developer': ['node', 'sql'] },
      completedTaskIds: ['task-be-1'],
    }

    const put = await request(app).put(`/api/v1/workspaces/${clientId}/state`).send(payload)
    expect(put.status).toBe(200)
    expect(put.body.state.profile.name).toBe('Jordan Lee')

    const get = await request(app).get(`/api/v1/workspaces/${clientId}/state`)
    expect(get.status).toBe(200)
    expect(get.body.state.userSkills).toEqual(['react', 'sql'])
    expect(get.body.state.careerChecklistOverrides['backend-developer']).toEqual([
      'node',
      'sql',
    ])
    expect(get.body.state.completedTaskIds).toEqual(['task-be-1'])
  })

  it('migrates browser data without dropping server progress', async () => {
    await request(app)
      .put(`/api/v1/workspaces/${clientId}/state`)
      .send({
        ...DEFAULT_STATE,
        userSkills: ['docker'],
        completedTaskIds: ['task-cloud-1'],
      })

    const migrate = await request(app)
      .post(`/api/v1/workspaces/${clientId}/migrate`)
      .send({
        state: {
          ...DEFAULT_STATE,
          userSkills: ['kubernetes'],
          completedTaskIds: ['task-devops-1'],
        },
      })

    expect(migrate.status).toBe(200)
    expect(migrate.body.merged).toBe(true)
    expect(migrate.body.state.userSkills.sort()).toEqual(['docker', 'kubernetes'].sort())
    expect(migrate.body.state.completedTaskIds.sort()).toEqual(
      ['task-cloud-1', 'task-devops-1'].sort(),
    )
  })
})
import request from 'supertest'
import { describe, expect, it, beforeEach } from 'vitest'
import { createApp } from '../src/app.js'
import { openDatabase } from '../src/db/connection.js'
import { DEFAULT_STATE } from '../src/defaults.js'

const guestClientId = 'guest-workspace-12345678'

/**
 * Regression: Account A data must not merge into Account B on login when B already has a workspace.
 * Uses isolated in-memory SQLite per test file run.
 */
describe('account switching (isolated DB)', () => {
  let db = openDatabase(':memory:')
  let app = createApp(db)

  const accountA = {
    email: 'temp-a-switch@example.com',
    password: 'passwordAAA1',
    profileName: 'TEMP_ACCOUNT_A',
    skill: 'pen-testing',
    task: 'task-sec-5',
    projectNotes: 'Account A private notes',
  }
  const accountB = {
    email: 'temp-b-switch@example.com',
    password: 'passwordBBB2',
    profileName: 'TEMP_ACCOUNT_B',
    skill: 'vue',
  }

  beforeEach(() => {
    db = openDatabase(':memory:')
    app = createApp(db)
  })

  it('login does not merge stale browser payload into existing Account B workspace', async () => {
    const agentA = request.agent(app)
    const regA = await agentA.post('/api/v1/auth/register').send({
      email: accountA.email,
      password: accountA.password,
      displayName: 'Temp A',
    })
    expect(regA.status).toBe(201)

    await agentA.put('/api/v1/auth/me/state').set('X-SkillGraph-User-Id', regA.body.user.id).send({
      ...DEFAULT_STATE,
      profile: { ...DEFAULT_STATE.profile, name: accountA.profileName },
      userSkills: [accountA.skill],
      completedTaskIds: [accountA.task],
      projectTracking: {
        'proj-4': {
          projectId: 'proj-4',
          status: 'in_progress',
          notes: accountA.projectNotes,
          githubUrl: 'https://github.com/temp-a/private',
          demoUrl: '',
          updatedAt: new Date().toISOString(),
        },
      },
    })

    const agentB = request.agent(app)
    const regB = await agentB.post('/api/v1/auth/register').send({
      email: accountB.email,
      password: accountB.password,
      displayName: 'Temp B',
    })
    await agentB.put('/api/v1/auth/me/state').set('X-SkillGraph-User-Id', regB.body.user.id).send({
      ...DEFAULT_STATE,
      profile: { ...DEFAULT_STATE.profile, name: accountB.profileName },
      userSkills: [accountB.skill],
      completedTaskIds: [],
      projectTracking: {},
    })

    await agentA.post('/api/v1/auth/logout')

    const staleBrowserPayload = {
      ...DEFAULT_STATE,
      profile: { ...DEFAULT_STATE.profile, name: accountA.profileName },
      userSkills: [accountA.skill, 'javascript'],
      completedTaskIds: [accountA.task, 'task-fe-1'],
      projectTracking: {
        'proj-4': {
          projectId: 'proj-4',
          status: 'completed',
          notes: accountA.projectNotes,
          githubUrl: 'https://github.com/temp-a/private',
          demoUrl: '',
          updatedAt: new Date().toISOString(),
        },
      },
    }

    const loginB = await agentB.post('/api/v1/auth/login').send({
      email: accountB.email,
      password: accountB.password,
      anonymousClientId: guestClientId,
      localState: staleBrowserPayload,
    })
    expect(loginB.status).toBe(200)

    const bState = await agentB.get('/api/v1/auth/me/state')
    expect(bState.body.state.profile.name).toBe(accountB.profileName)
    expect(bState.body.state.userSkills).toEqual([accountB.skill])
    expect(bState.body.state.completedTaskIds).toEqual([])
    expect(bState.body.state.projectTracking['proj-4']).toBeUndefined()
    expect(bState.body.state.userSkills).not.toContain(accountA.skill)
  })

  it('Account A and B remain isolated after sequential logins', async () => {
    const agentA = request.agent(app)
    const regA = await agentA.post('/api/v1/auth/register').send({
      email: accountA.email,
      password: accountA.password,
    })
    await agentA.put('/api/v1/auth/me/state').set('X-SkillGraph-User-Id', regA.body.user.id).send({
      ...DEFAULT_STATE,
      profile: { ...DEFAULT_STATE.profile, name: accountA.profileName },
      userSkills: ['rust'],
      completedTaskIds: ['task-cloud-1'],
    })

    const agentB = request.agent(app)
    const regB = await agentB.post('/api/v1/auth/register').send({
      email: accountB.email,
      password: accountB.password,
    })
    await agentB.put('/api/v1/auth/me/state').set('X-SkillGraph-User-Id', regB.body.user.id).send({
      ...DEFAULT_STATE,
      profile: { ...DEFAULT_STATE.profile, name: accountB.profileName },
      userSkills: ['go'],
      completedTaskIds: ['task-devops-1'],
    })

    const checkA = await agentA.get('/api/v1/auth/me/state')
    const checkB = await agentB.get('/api/v1/auth/me/state')

    expect(checkA.body.state.profile.name).toBe(accountA.profileName)
    expect(checkA.body.state.userSkills).toEqual(['rust'])
    expect(checkB.body.state.profile.name).toBe(accountB.profileName)
    expect(checkB.body.state.userSkills).toEqual(['go'])
    expect(checkB.body.state.completedTaskIds).toEqual(['task-devops-1'])
    expect(checkA.body.state.completedTaskIds).toEqual(['task-cloud-1'])
  })
})

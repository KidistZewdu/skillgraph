import request from 'supertest'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import { openDatabase } from '../src/db/connection.js'
import { DEFAULT_STATE } from '../src/defaults.js'

const contextHeader = 'X-SkillGraph-User-Id'

describe('account context across browser tabs', () => {
  let db: ReturnType<typeof openDatabase>
  let app: ReturnType<typeof createApp>
  beforeEach(() => { db = openDatabase(':memory:'); app = createApp(db) })
  afterEach(() => db.close())

  it('requires account context for saves and migrations without changing existing data', async () => {
    const browser = request.agent(app)
    const registered = await browser.post('/api/v1/auth/register').send({
      email: 'context-required@example.test', password: 'test-password-1',
    })
    const id = registered.body.user.id
    const before = await browser.get('/api/v1/auth/me/state').set(contextHeader, id)
    const state = { ...before.body.state, profile: { ...DEFAULT_STATE.profile, name: 'Unaccepted edit' } }
    const save = await browser.put('/api/v1/auth/me/state').send(state)
    const merge = await browser.post('/api/v1/auth/me/migrate').send({ state })
    expect(save.status).toBe(428)
    expect(save.body.code).toBe('ACCOUNT_CONTEXT_REQUIRED')
    expect(merge.status).toBe(428)
    const after = await browser.get('/api/v1/auth/me/state').set(contextHeader, id)
    expect(after.body).toEqual(before.body)
  })

  it('rejects an old tab after the shared browser cookie switches accounts', async () => {
    const browser = request.agent(app)
    const first = await browser.post('/api/v1/auth/register').send({
      email: 'context-a@example.test', password: 'test-password-a',
    })
    const aId = first.body.user.id
    const aState = {
      ...structuredClone(DEFAULT_STATE),
      profile: { ...DEFAULT_STATE.profile, name: 'Temporary account A' },
      userSkills: ['react'], completedTaskIds: ['task-fs-1'],
    }
    expect((await browser.put('/api/v1/auth/me/state').set(contextHeader, aId).send(aState)).status).toBe(200)

    // Both tabs share this cookie jar, but the old tab still holds account A's state.
    const second = await browser.post('/api/v1/auth/register').send({
      email: 'context-b@example.test', password: 'test-password-b',
    })
    const bId = second.body.user.id
    const bBefore = await browser.get('/api/v1/auth/me/state').set(contextHeader, bId)
    for (const response of [
      await browser.get('/api/v1/auth/me/state').set(contextHeader, aId),
      await browser.put('/api/v1/auth/me/state').set(contextHeader, aId).send(aState),
      await browser.post('/api/v1/auth/me/migrate').set(contextHeader, aId).send({ state: aState }),
    ]) {
      expect(response.status).toBe(409)
      expect(response.body.code).toBe('ACCOUNT_CHANGED')
    }
    const bAfter = await browser.get('/api/v1/auth/me/state').set(contextHeader, bId)
    expect(bAfter.body).toEqual(bBefore.body)

    const returned = await browser.post('/api/v1/auth/login').send({
      email: 'context-a@example.test', password: 'test-password-a', localState: bBefore.body.state,
    })
    expect(returned.body.state.state).toEqual(aState)
  })

  it('rejects a save from a tab whose session has been signed out', async () => {
    const browser = request.agent(app)
    const registered = await browser.post('/api/v1/auth/register').send({
      email: 'context-expired@example.test', password: 'test-password-1',
    })
    await browser.post('/api/v1/auth/logout')
    const staleSave = await browser.put('/api/v1/auth/me/state')
      .set(contextHeader, registered.body.user.id).send(DEFAULT_STATE)
    expect(staleSave.status).toBe(401)
  })
})

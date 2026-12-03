import { Router } from 'express'
import type { SqliteDb } from '../db/types.js'
import { SESSION_COOKIE, SESSION_COOKIE_OPTIONS } from '../config/sessionCookie.js'
import { requireAccountContext, requireAuth } from '../middleware/auth.js'
import { migrateProgressToUser } from '../services/workspaceMigration.js'
import { createSession, deleteSession } from '../services/sessionRepository.js'
import { authenticateUser, createUser } from '../services/userRepository.js'
import { loadState, saveState } from '../services/stateRepository.js'
import { mergePersistedState } from '../lib/mergeState.js'
import type { AppPersistedState } from '../types/state.js'
import { appStateSchema } from '../validation/stateSchema.js'
import { loginSchema, registerSchema } from '../validation/authSchema.js'

export function createAuthRouter(db: SqliteDb): Router {
  const router = Router()

  router.get('/me', (req, res) => {
    if (!req.user) {
      res.status(200).json({ user: null })
      return
    }
    res.json({ user: req.user })
  })

  router.post('/register', async (req, res) => {
    const parsed = registerSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid registration', details: parsed.error.flatten() })
      return
    }
    try {
      const { email, password, displayName, anonymousClientId, localState } = parsed.data
      const user = await createUser(
        db,
        email,
        password,
        displayName ?? email.split('@')[0] ?? 'User',
      )
      migrateProgressToUser(db, user.id, { anonymousClientId, localState })
      const session = createSession(db, user.id)
      res.cookie(SESSION_COOKIE, session.token, SESSION_COOKIE_OPTIONS)
      const state = loadState(db, user.id)
      res.status(201).json({ user, state })
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Registration failed'
      const status = message === 'Email already registered' ? 409 : 400
      res.status(status).json({ error: message })
    }
  })

  router.post('/login', async (req, res) => {
    const parsed = loginSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid login', details: parsed.error.flatten() })
      return
    }
    try {
      const { email, password, anonymousClientId, localState } = parsed.data
      const user = await authenticateUser(db, email, password)
      if (!user) {
        res.status(401).json({ error: 'Invalid email or password' })
        return
      }
      // Login never merges browser payloads — prevents cross-account cache bleed (migrate on register only).
      void anonymousClientId
      void localState
      const session = createSession(db, user.id)
      res.cookie(SESSION_COOKIE, session.token, SESSION_COOKIE_OPTIONS)
      const state = loadState(db, user.id)
      res.status(200).json({ user, state })
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Login failed' })
    }
  })

  router.post('/logout', (req, res) => {
    const token = req.cookies?.[SESSION_COOKIE] as string | undefined
    if (token) deleteSession(db, token)
    res.clearCookie(SESSION_COOKIE, { ...SESSION_COOKIE_OPTIONS, maxAge: 0 })
    res.json({ ok: true })
  })

  router.get('/me/state', requireAuth, requireAccountContext, (req, res) => {
    try {
      const data = loadState(db, req.user!.id)
      if (!data) {
        res.status(404).json({ error: 'Workspace not found' })
        return
      }
      res.json(data)
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Bad request' })
    }
  })

  router.put('/me/state', requireAuth, requireAccountContext, (req, res) => {
    const parsed = appStateSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid state payload', details: parsed.error.flatten() })
      return
    }
    try {
      const saved = saveState(db, req.user!.id, parsed.data as AppPersistedState)
      res.json(saved)
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Save failed' })
    }
  })

  router.post('/me/migrate', requireAuth, requireAccountContext, (req, res) => {
    const parsed = appStateSchema.safeParse(req.body?.state ?? req.body)
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid migration payload', details: parsed.error.flatten() })
      return
    }
    try {
      const local = parsed.data as AppPersistedState
      const remote = loadState(db, req.user!.id)
      const merged = mergePersistedState(remote?.state ?? null, local)
      const saved = saveState(db, req.user!.id, merged)
      res.json({ ...saved, merged: true })
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Migration failed' })
    }
  })

  return router
}

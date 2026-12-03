import { Router } from 'express'
import type { SqliteDb } from '../db/types.js'
import { mergePersistedState } from '../lib/mergeState.js'
import { ensureWorkspace, loadState, saveState } from '../services/stateRepository.js'
import type { AppPersistedState } from '../types/state.js'
import { appStateSchema } from '../validation/stateSchema.js'

export function createStateRouter(db: SqliteDb): Router {
  const router = Router()

  router.get('/:clientId/state', (req, res) => {
    try {
      const data = loadState(db, req.params.clientId)
      if (!data) {
        res.status(404).json({ error: 'Workspace not found' })
        return
      }
      res.json(data)
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Bad request' })
    }
  })

  router.put('/:clientId/state', (req, res) => {
    const parsed = appStateSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid state payload', details: parsed.error.flatten() })
      return
    }
    try {
      const saved = saveState(db, req.params.clientId, parsed.data as AppPersistedState)
      res.json(saved)
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Save failed' })
    }
  })

  router.post('/:clientId/migrate', (req, res) => {
    const parsed = appStateSchema.safeParse(req.body?.state ?? req.body)
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid migration payload', details: parsed.error.flatten() })
      return
    }
    try {
      const local = parsed.data as AppPersistedState
      const remote = loadState(db, req.params.clientId)
      const merged = mergePersistedState(remote?.state ?? null, local)
      const saved = saveState(db, req.params.clientId, merged)
      res.json({
        ...saved,
        merged: true,
        hadServerData: Boolean(remote),
        hadLocalData: Boolean(req.body),
      })
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Migration failed' })
    }
  })

  router.post('/:clientId/bootstrap', (req, res) => {
    try {
      const saved = ensureWorkspace(db, req.params.clientId)
      res.json(saved)
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Bootstrap failed' })
    }
  })

  return router
}
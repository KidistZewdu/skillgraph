import cookieParser from 'cookie-parser'
import cors from 'cors'
import express from 'express'
import type { SqliteDb } from './db/types.js'
import { createAuthMiddleware } from './middleware/auth.js'
import { createAuthRouter } from './routes/auth.js'
import { createStateRouter } from './routes/state.js'

export function createApp(db: SqliteDb) {
  const app = express()

  const corsOrigin = process.env.CORS_ORIGIN ?? 'http://localhost:5173'
  app.use(
    cors({
      origin: corsOrigin,
      credentials: true,
    }),
  )
  app.use(cookieParser())
  app.use(express.json({ limit: '1mb' }))
  app.use(createAuthMiddleware(db))

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'skillgraph-api',
      milestone: 3,
      auth: true,
      resumeImport: 'client_local_rule_based',
    })
  })

  app.use('/api/v1/auth', createAuthRouter(db))
  app.use('/api/v1/workspaces', createStateRouter(db))

  app.use(
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction,
    ) => {
      console.error(err)
      res.status(500).json({ error: 'Internal server error' })
    },
  )

  return app
}
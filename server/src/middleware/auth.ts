import type { NextFunction, Request, Response } from 'express'
import type { SqliteDb } from '../db/types.js'
import { SESSION_COOKIE } from '../config/sessionCookie.js'
import { findUserById } from '../services/userRepository.js'
import { purgeExpiredSessions, resolveSessionUserId } from '../services/sessionRepository.js'
import type { PublicUser } from '../services/userRepository.js'

declare global {
  namespace Express {
    interface Request {
      user?: PublicUser
    }
  }
}

export function createAuthMiddleware(db: SqliteDb) {
  return function attachUser(req: Request, _res: Response, next: NextFunction) {
    const token = req.cookies?.[SESSION_COOKIE] as string | undefined
    if (token) {
      purgeExpiredSessions(db)
      const userId = resolveSessionUserId(db, token)
      if (userId) {
        req.user = findUserById(db, userId) ?? undefined
      }
    }
    next()
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' })
    return
  }
  next()
}

/** Reject an old tab's state when its session cookie now belongs to another user. */
export function requireAccountContext(req: Request, res: Response, next: NextFunction) {
  const expectedUserId = req.get('X-SkillGraph-User-Id')
  if (!expectedUserId) {
    if (req.method === 'GET' || req.method === 'HEAD') {
      next()
      return
    }
    res.status(428).json({
      code: 'ACCOUNT_CONTEXT_REQUIRED',
      error: 'Reload SkillGraph before saving account data.',
    })
    return
  }
  if (expectedUserId !== req.user?.id) {
    res.status(409).json({
      code: 'ACCOUNT_CHANGED',
      error: 'The signed-in account changed. Reload SkillGraph to continue.',
    })
    return
  }
  next()
}

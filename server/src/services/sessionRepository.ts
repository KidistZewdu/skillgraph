import type { SqliteDb } from '../db/types.js'
import { createSessionToken, hashSessionToken } from '../lib/crypto.js'

const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 14 // 14 days

export function createSession(db: SqliteDb, userId: string): { token: string; expiresAt: string } {
  const token = createSessionToken()
  const tokenHash = hashSessionToken(token)
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString()
  db.prepare(
    `INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)`,
  ).run(tokenHash, userId, expiresAt)
  return { token, expiresAt }
}

export function deleteSession(db: SqliteDb, token: string): void {
  const tokenHash = hashSessionToken(token)
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash)
}

export function deleteSessionsForUser(db: SqliteDb, userId: string): void {
  db.prepare('DELETE FROM sessions WHERE user_id = ?').run(userId)
}

export function resolveSessionUserId(db: SqliteDb, token: string): string | null {
  const tokenHash = hashSessionToken(token)
  const row = db
    .prepare(`SELECT user_id, expires_at FROM sessions WHERE token_hash = ?`)
    .get(tokenHash) as { user_id: string; expires_at: string } | undefined
  if (!row) return null
  if (new Date(row.expires_at).getTime() < Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash)
    return null
  }
  return row.user_id
}

export function purgeExpiredSessions(db: SqliteDb): void {
  db.prepare(`DELETE FROM sessions WHERE expires_at < ?`).run(new Date().toISOString())
}
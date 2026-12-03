import { randomUUID } from 'node:crypto'
import type { SqliteDb } from '../db/types.js'
import { hashPassword, verifyPassword } from '../lib/crypto.js'

export interface UserRow {
  id: string
  email: string
  display_name: string
  created_at: string
}

export interface PublicUser {
  id: string
  email: string
  displayName: string
}

export async function createUser(
  db: SqliteDb,
  email: string,
  password: string,
  displayName: string,
): Promise<PublicUser> {
  const normalized = email.trim().toLowerCase()
  const existing = db
    .prepare('SELECT id FROM users WHERE email = ? COLLATE NOCASE')
    .get(normalized) as { id: string } | undefined
  if (existing) {
    throw new Error('Email already registered')
  }

  const id = randomUUID()
  const passwordHash = await hashPassword(password)
  const createdAt = new Date().toISOString()

  db.prepare(
    `INSERT INTO users (id, email, password_hash, display_name, created_at)
     VALUES (?, ?, ?, ?, ?)`,
  ).run(id, normalized, passwordHash, displayName.trim(), createdAt)

  return { id, email: normalized, displayName: displayName.trim() }
}

export async function authenticateUser(
  db: SqliteDb,
  email: string,
  password: string,
): Promise<PublicUser | null> {
  const normalized = email.trim().toLowerCase()
  const row = db
    .prepare(
      `SELECT id, email, password_hash, display_name FROM users WHERE email = ? COLLATE NOCASE`,
    )
    .get(normalized) as
    | { id: string; email: string; password_hash: string; display_name: string }
    | undefined
  if (!row) return null
  const valid = await verifyPassword(password, row.password_hash)
  if (!valid) return null
  return { id: row.id, email: row.email, displayName: row.display_name }
}

export function findUserById(db: SqliteDb, userId: string): PublicUser | null {
  const row = db
    .prepare(`SELECT id, email, display_name FROM users WHERE id = ?`)
    .get(userId) as { id: string; email: string; display_name: string } | undefined
  if (!row) return null
  return { id: row.id, email: row.email, displayName: row.display_name }
}
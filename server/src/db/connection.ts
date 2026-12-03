import fs from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { applyMigrations } from './schema.js'
import type { SqliteDb } from './types.js'

const DEFAULT_DB_DIR = path.resolve(process.cwd(), 'data')
const DEFAULT_DB_PATH = path.join(DEFAULT_DB_DIR, 'skillgraph.db')

export function resolveDbPath(): string {
  return process.env.SKILLGRAPH_DB_PATH ?? DEFAULT_DB_PATH
}

export function openDatabase(dbPath = resolveDbPath()): SqliteDb {
  if (dbPath !== ':memory:') {
    const dir = path.dirname(dbPath)
    fs.mkdirSync(dir, { recursive: true })
  }
  const db = new DatabaseSync(dbPath)
  db.exec('PRAGMA journal_mode = WAL')
  applyMigrations(db)
  return db
}
import type { DatabaseSync } from 'node:sqlite'

export type SqliteDb = DatabaseSync

export function runTransaction(db: SqliteDb, fn: () => void): void {
  db.exec('BEGIN IMMEDIATE')
  try {
    fn()
    db.exec('COMMIT')
  } catch (err) {
    db.exec('ROLLBACK')
    throw err
  }
}
import type { SqliteDb } from './types.js'

export function applyMigrations(db: SqliteDb): void {
  db.exec(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL,
      display_name TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
    CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);

    CREATE TABLE IF NOT EXISTS workspaces (
      client_id TEXT PRIMARY KEY,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS profiles (
      client_id TEXT PRIMARY KEY REFERENCES workspaces(client_id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      title TEXT NOT NULL,
      bio TEXT NOT NULL,
      location TEXT NOT NULL,
      years_experience INTEGER NOT NULL,
      linkedin TEXT NOT NULL,
      github TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_preferences (
      client_id TEXT PRIMARY KEY REFERENCES workspaces(client_id) ON DELETE CASCADE,
      target_career TEXT,
      theme TEXT NOT NULL,
      sidebar_collapsed INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS user_skills (
      client_id TEXT NOT NULL REFERENCES workspaces(client_id) ON DELETE CASCADE,
      skill_id TEXT NOT NULL,
      PRIMARY KEY (client_id, skill_id)
    );

    CREATE TABLE IF NOT EXISTS career_checklist_skills (
      client_id TEXT NOT NULL REFERENCES workspaces(client_id) ON DELETE CASCADE,
      career_id TEXT NOT NULL,
      skill_id TEXT NOT NULL,
      PRIMARY KEY (client_id, career_id, skill_id)
    );

    CREATE TABLE IF NOT EXISTS completed_tasks (
      client_id TEXT NOT NULL REFERENCES workspaces(client_id) ON DELETE CASCADE,
      task_id TEXT NOT NULL,
      PRIMARY KEY (client_id, task_id)
    );

    CREATE TABLE IF NOT EXISTS earned_certificates (
      client_id TEXT NOT NULL REFERENCES workspaces(client_id) ON DELETE CASCADE,
      cert_id TEXT NOT NULL,
      PRIMARY KEY (client_id, cert_id)
    );

    CREATE TABLE IF NOT EXISTS project_tracking (
      client_id TEXT NOT NULL REFERENCES workspaces(client_id) ON DELETE CASCADE,
      project_id TEXT NOT NULL,
      status TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      github_url TEXT NOT NULL DEFAULT '',
      demo_url TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL,
      PRIMARY KEY (client_id, project_id)
    );

    CREATE TABLE IF NOT EXISTS personal_certificates (
      client_id TEXT NOT NULL REFERENCES workspaces(client_id) ON DELETE CASCADE,
      cert_id TEXT NOT NULL,
      name TEXT NOT NULL,
      issuer TEXT NOT NULL,
      issued_at TEXT NOT NULL,
      credential_url TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL,
      PRIMARY KEY (client_id, cert_id)
    );
  `)
}
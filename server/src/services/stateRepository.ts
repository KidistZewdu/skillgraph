import { DEFAULT_STATE } from '../defaults.js'
import type { SqliteDb } from '../db/types.js'
import { runTransaction } from '../db/types.js'
import type { AppPersistedState, CareerId, StateResponse } from '../types/state.js'

const ANON_WORKSPACE_RE = /^[a-zA-Z0-9_-]{8,64}$/
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export function assertWorkspaceId(workspaceId: string): void {
  if (!ANON_WORKSPACE_RE.test(workspaceId) && !UUID_RE.test(workspaceId)) {
    throw new Error('Invalid workspace id')
  }
}

/** @deprecated use assertWorkspaceId */
export function assertClientId(clientId: string): void {
  assertWorkspaceId(clientId)
}

export function loadState(db: SqliteDb, clientId: string): StateResponse | null {
  assertWorkspaceId(clientId)
  const workspace = db
    .prepare('SELECT updated_at FROM workspaces WHERE client_id = ?')
    .get(clientId) as { updated_at: string } | undefined
  if (!workspace) return null

  const profileRow = db
    .prepare(
      `SELECT name, email, title, bio, location, years_experience, linkedin, github
       FROM profiles WHERE client_id = ?`,
    )
    .get(clientId) as Record<string, unknown>

  const prefs = db
    .prepare(
      `SELECT target_career, theme, sidebar_collapsed FROM user_preferences WHERE client_id = ?`,
    )
    .get(clientId) as {
    target_career: string | null
    theme: string
    sidebar_collapsed: number
  }

  const userSkills = db
    .prepare('SELECT skill_id FROM user_skills WHERE client_id = ? ORDER BY skill_id')
    .all(clientId) as { skill_id: string }[]

  const checklistRows = db
    .prepare(
      `SELECT career_id, skill_id FROM career_checklist_skills WHERE client_id = ? ORDER BY career_id, skill_id`,
    )
    .all(clientId) as { career_id: CareerId; skill_id: string }[]

  const completedTasks = db
    .prepare('SELECT task_id FROM completed_tasks WHERE client_id = ? ORDER BY task_id')
    .all(clientId) as { task_id: string }[]

  const certs = db
    .prepare('SELECT cert_id FROM earned_certificates WHERE client_id = ? ORDER BY cert_id')
    .all(clientId) as { cert_id: string }[]

  const personalCertRows = db
    .prepare(
      `SELECT cert_id, name, issuer, issued_at, credential_url, updated_at
       FROM personal_certificates WHERE client_id = ? ORDER BY issued_at DESC`,
    )
    .all(clientId) as {
    cert_id: string
    name: string
    issuer: string
    issued_at: string
    credential_url: string
    updated_at: string
  }[]

  const trackingRows = db
    .prepare(
      `SELECT project_id, status, notes, github_url, demo_url, updated_at
       FROM project_tracking WHERE client_id = ? ORDER BY project_id`,
    )
    .all(clientId) as {
    project_id: string
    status: string
    notes: string
    github_url: string
    demo_url: string
    updated_at: string
  }[]

  const careerChecklistOverrides: Partial<Record<CareerId, string[]>> = {}
  for (const row of checklistRows) {
    const list = careerChecklistOverrides[row.career_id] ?? []
    list.push(row.skill_id)
    careerChecklistOverrides[row.career_id] = list
  }

  const state: AppPersistedState = {
    profile: {
      name: String(profileRow.name),
      email: String(profileRow.email),
      title: String(profileRow.title),
      bio: String(profileRow.bio),
      location: String(profileRow.location),
      yearsExperience: Number(profileRow.years_experience),
      linkedin: String(profileRow.linkedin),
      github: String(profileRow.github),
    },
    userSkills: userSkills.map((r) => r.skill_id),
    targetCareer: (prefs.target_career as CareerId | null) ?? null,
    careerChecklistOverrides,
    completedTaskIds: completedTasks.map((r) => r.task_id),
    earnedCertificateIds: certs.map((r) => r.cert_id),
    theme: prefs.theme as AppPersistedState['theme'],
    sidebarCollapsed: Boolean(prefs.sidebar_collapsed),
    projectTracking: Object.fromEntries(
      trackingRows.map((row) => [
        row.project_id,
        {
          projectId: row.project_id,
          status: row.status as AppPersistedState['projectTracking'][string]['status'],
          notes: row.notes,
          githubUrl: row.github_url,
          demoUrl: row.demo_url,
          updatedAt: row.updated_at,
        },
      ]),
    ),
    personalCertificates: personalCertRows.map((row) => ({
      id: row.cert_id,
      name: row.name,
      issuer: row.issuer,
      issuedAt: row.issued_at,
      credentialUrl: row.credential_url,
      updatedAt: row.updated_at,
    })),
  }

  return { state, updatedAt: workspace.updated_at }
}

export function saveState(
  db: SqliteDb,
  clientId: string,
  state: AppPersistedState,
): StateResponse {
  assertWorkspaceId(clientId)
  const updatedAt = new Date().toISOString()

  runTransaction(db, () => {
    db.prepare(
      `INSERT INTO workspaces (client_id, updated_at) VALUES (?, ?)
       ON CONFLICT(client_id) DO UPDATE SET updated_at = excluded.updated_at`,
    ).run(clientId, updatedAt)

    db.prepare(
      `INSERT INTO profiles (
        client_id, name, email, title, bio, location, years_experience, linkedin, github
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(client_id) DO UPDATE SET
        name = excluded.name,
        email = excluded.email,
        title = excluded.title,
        bio = excluded.bio,
        location = excluded.location,
        years_experience = excluded.years_experience,
        linkedin = excluded.linkedin,
        github = excluded.github`,
    ).run(
      clientId,
      state.profile.name,
      state.profile.email,
      state.profile.title,
      state.profile.bio,
      state.profile.location,
      state.profile.yearsExperience,
      state.profile.linkedin,
      state.profile.github,
    )

    db.prepare(
      `INSERT INTO user_preferences (client_id, target_career, theme, sidebar_collapsed)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(client_id) DO UPDATE SET
         target_career = excluded.target_career,
         theme = excluded.theme,
         sidebar_collapsed = excluded.sidebar_collapsed`,
    ).run(
      clientId,
      state.targetCareer,
      state.theme,
      state.sidebarCollapsed ? 1 : 0,
    )

    db.prepare('DELETE FROM user_skills WHERE client_id = ?').run(clientId)
    const insertSkill = db.prepare(
      'INSERT INTO user_skills (client_id, skill_id) VALUES (?, ?)',
    )
    for (const skillId of state.userSkills) {
      insertSkill.run(clientId, skillId)
    }

    db.prepare('DELETE FROM career_checklist_skills WHERE client_id = ?').run(clientId)
    const insertChecklist = db.prepare(
      'INSERT INTO career_checklist_skills (client_id, career_id, skill_id) VALUES (?, ?, ?)',
    )
    for (const [careerId, skillIds] of Object.entries(state.careerChecklistOverrides)) {
      for (const skillId of skillIds ?? []) {
        insertChecklist.run(clientId, careerId, skillId)
      }
    }

    db.prepare('DELETE FROM completed_tasks WHERE client_id = ?').run(clientId)
    const insertTask = db.prepare(
      'INSERT INTO completed_tasks (client_id, task_id) VALUES (?, ?)',
    )
    for (const taskId of state.completedTaskIds) {
      insertTask.run(clientId, taskId)
    }

    db.prepare('DELETE FROM earned_certificates WHERE client_id = ?').run(clientId)
    const insertCert = db.prepare(
      'INSERT INTO earned_certificates (client_id, cert_id) VALUES (?, ?)',
    )
    for (const certId of state.earnedCertificateIds) {
      insertCert.run(clientId, certId)
    }

    db.prepare('DELETE FROM project_tracking WHERE client_id = ?').run(clientId)
    const insertProject = db.prepare(
      `INSERT INTO project_tracking (
        client_id, project_id, status, notes, github_url, demo_url, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    for (const entry of Object.values(state.projectTracking ?? {})) {
      insertProject.run(
        clientId,
        entry.projectId,
        entry.status,
        entry.notes,
        entry.githubUrl,
        entry.demoUrl,
        entry.updatedAt,
      )
    }

    db.prepare('DELETE FROM personal_certificates WHERE client_id = ?').run(clientId)
    const insertPersonalCert = db.prepare(
      `INSERT INTO personal_certificates (
        client_id, cert_id, name, issuer, issued_at, credential_url, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    for (const cert of state.personalCertificates ?? []) {
      insertPersonalCert.run(
        clientId,
        cert.id,
        cert.name,
        cert.issuer,
        cert.issuedAt,
        cert.credentialUrl ?? '',
        cert.updatedAt,
      )
    }
  })

  return { state, updatedAt }
}

export function ensureWorkspace(db: SqliteDb, clientId: string): StateResponse {
  const existing = loadState(db, clientId)
  if (existing) return existing
  return saveState(db, clientId, structuredClone(DEFAULT_STATE))
}
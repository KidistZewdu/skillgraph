import { z } from 'zod'
import type { AppPersistedState } from '../types/index.ts'
import { appStateSchema } from './appStateSchema.ts'

export const SKILLGRAPH_BACKUP_VERSION = 1

export type SkillgraphBackupFile = {
  version: typeof SKILLGRAPH_BACKUP_VERSION
  exportedAt?: string
  state: AppPersistedState
}

export type BackupParseResult =
  | {
      ok: true
      state: AppPersistedState
      meta: { version: number; exportedAt?: string; legacyRoot: boolean }
    }
  | { ok: false; error: string; details?: string[] }

function flattenZodError(error: z.ZodError): string[] {
  return error.issues.map((issue) => {
    const path = issue.path.length ? issue.path.join('.') : 'workspace'
    return `${path}: ${issue.message}`
  })
}

export function parseSkillgraphBackup(raw: unknown): BackupParseResult {
  if (raw === null || typeof raw !== 'object') {
    return { ok: false, error: 'Backup must be a JSON object.' }
  }

  const envelope = raw as Record<string, unknown>
  let stateCandidate: unknown
  let version = SKILLGRAPH_BACKUP_VERSION
  let exportedAt: string | undefined
  let legacyRoot = false

  if (envelope.state !== undefined && envelope.state !== null && typeof envelope.state === 'object') {
    if (typeof envelope.version === 'number') {
      version = envelope.version
    }
    if (version !== SKILLGRAPH_BACKUP_VERSION) {
      return {
        ok: false,
        error: `Unsupported backup version ${version}. This app expects version ${SKILLGRAPH_BACKUP_VERSION}.`,
      }
    }
    exportedAt = typeof envelope.exportedAt === 'string' ? envelope.exportedAt : undefined
    stateCandidate = envelope.state
  } else if ('profile' in envelope && 'userSkills' in envelope) {
    legacyRoot = true
    stateCandidate = envelope
  } else {
    return {
      ok: false,
      error: 'Backup must include a "state" object or be a full workspace export.',
    }
  }

  const parsed = appStateSchema.safeParse(stateCandidate)
  if (!parsed.success) {
    return {
      ok: false,
      error: 'Backup failed validation. Your current data was not changed.',
      details: flattenZodError(parsed.error),
    }
  }

  return {
    ok: true,
    state: parsed.data as AppPersistedState,
    meta: { version, exportedAt, legacyRoot },
  }
}

export function buildSkillgraphBackup(state: AppPersistedState): SkillgraphBackupFile {
  return {
    version: SKILLGRAPH_BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    state,
  }
}

export function summarizeBackup(state: AppPersistedState): {
  profileName: string
  skillCount: number
  completedTasks: number
  personalCertificates: number
  projectTrackingEntries: number
  earnedExampleCerts: number
} {
  return {
    profileName: state.profile.name,
    skillCount: state.userSkills.length,
    completedTasks: state.completedTaskIds.length,
    personalCertificates: state.personalCertificates?.length ?? 0,
    projectTrackingEntries: Object.keys(state.projectTracking ?? {}).length,
    earnedExampleCerts: state.earnedCertificateIds.length,
  }
}

export function formatBackupConfirmMessage(state: AppPersistedState): string {
  const s = summarizeBackup(state)
  return [
    'Replace your current workspace with this backup?',
    '',
    `Profile: ${s.profileName}`,
    `Skills: ${s.skillCount}`,
    `Completed learning tasks: ${s.completedTasks}`,
    `Personal certificates: ${s.personalCertificates}`,
    `Project progress entries: ${s.projectTrackingEntries}`,
    `Example certificate flags: ${s.earnedExampleCerts}`,
    '',
    'Your existing data will stay unchanged if validation or sync fails.',
  ].join('\n')
}

export function parseBackupJsonText(text: string): BackupParseResult | { ok: false; error: string } {
  try {
    return parseSkillgraphBackup(JSON.parse(text) as unknown)
  } catch {
    return { ok: false, error: 'Invalid JSON — could not parse the file.' }
  }
}
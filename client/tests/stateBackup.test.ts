import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  buildSkillgraphBackup,
  parseBackupJsonText,
  parseSkillgraphBackup,
} from '../src/lib/stateBackup.ts'

const defaultWorkspace = {
  profile: {
    name: 'Test User',
    email: 'test@example.com',
    title: 'Tester',
    bio: '',
    location: 'Remote',
    yearsExperience: 1,
    linkedin: '',
    github: '',
  },
  userSkills: ['javascript'],
  targetCareer: 'full-stack-developer' as const,
  careerChecklistOverrides: {},
  completedTaskIds: [] as string[],
  earnedCertificateIds: [] as string[],
  theme: 'system' as const,
  sidebarCollapsed: false,
  projectTracking: {},
  personalCertificates: [] as const,
}

const tempCert = {
  id: 'pc-client-backup-1',
  name: 'Client Cert',
  issuer: 'Issuer Co',
  issuedAt: '2024-06-01',
  credentialUrl: '',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

describe('client stateBackup', () => {
  it('parses wrapped exports with project and certificate data', () => {
    const state = {
      ...defaultWorkspace,
      personalCertificates: [tempCert],
      projectTracking: {
        'proj-2': {
          projectId: 'proj-2',
          status: 'in_progress' as const,
          notes: 'WIP',
          githubUrl: '',
          demoUrl: '',
          updatedAt: '2026-01-01T00:00:00.000Z',
        },
      },
    }
    const json = JSON.stringify(buildSkillgraphBackup(state))
    const result = parseBackupJsonText(json)
    assert.equal(result.ok, true)
    if (!result.ok) return
    assert.equal(result.state.personalCertificates.length, 1)
    assert.equal(result.state.projectTracking['proj-2'].notes, 'WIP')
  })

  it('rejects invalid JSON text', () => {
    const result = parseBackupJsonText('{ not json')
    assert.equal(result.ok, false)
    if (result.ok) return
    assert.match(result.error, /Invalid JSON/)
  })

  it('rejects invalid project status', () => {
    const bad = {
      ...defaultWorkspace,
      projectTracking: {
        x: {
          projectId: 'x',
          status: 'done',
          notes: '',
          githubUrl: '',
          demoUrl: '',
          updatedAt: '2026-01-01T00:00:00.000Z',
        },
      },
    }
    assert.equal(parseSkillgraphBackup(bad).ok, false)
  })
})
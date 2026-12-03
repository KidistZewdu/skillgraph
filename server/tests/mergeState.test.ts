import { describe, expect, it } from 'vitest'
import { DEFAULT_STATE } from '../src/defaults.js'
import { mergePersistedState } from '../src/lib/mergeState.js'
import type { AppPersistedState } from '../src/types/state.js'

describe('mergePersistedState', () => {
  it('returns local state when server is empty', () => {
    const local: AppPersistedState = {
      ...DEFAULT_STATE,
      userSkills: ['python', 'docker'],
      completedTaskIds: ['task-fs-1'],
    }
    const merged = mergePersistedState(null, local)
    expect(merged.userSkills).toEqual(expect.arrayContaining(['python', 'docker']))
    expect(merged.completedTaskIds).toContain('task-fs-1')
  })

  it('unions skills, tasks, and certificates without losing either side', () => {
    const server: AppPersistedState = {
      ...DEFAULT_STATE,
      userSkills: ['react', 'node'],
      completedTaskIds: ['task-fe-1'],
      earnedCertificateIds: ['cert-1'],
    }
    const local: AppPersistedState = {
      ...DEFAULT_STATE,
      userSkills: ['typescript', 'react'],
      completedTaskIds: ['task-fs-2'],
      earnedCertificateIds: ['cert-2'],
    }
    const merged = mergePersistedState(server, local)
    expect(merged.userSkills.sort()).toEqual(['node', 'react', 'typescript'].sort())
    expect(merged.completedTaskIds.sort()).toEqual(['task-fe-1', 'task-fs-2'].sort())
    expect(merged.earnedCertificateIds.sort()).toEqual(['cert-1', 'cert-2'].sort())
  })

  it('merges career checklist overrides per career', () => {
    const server: AppPersistedState = {
      ...DEFAULT_STATE,
      careerChecklistOverrides: {
        'frontend-developer': ['html-css', 'react'],
      },
    }
    const local: AppPersistedState = {
      ...DEFAULT_STATE,
      careerChecklistOverrides: {
        'frontend-developer': ['typescript', 'react'],
      },
    }
    const merged = mergePersistedState(server, local)
    expect(merged.careerChecklistOverrides['frontend-developer']?.sort()).toEqual(
      ['html-css', 'react', 'typescript'].sort(),
    )
  })

  it('is idempotent when merging the same progress twice', () => {
    const local: AppPersistedState = {
      ...DEFAULT_STATE,
      userSkills: ['go', 'rust'],
      completedTaskIds: ['task-devops-1'],
    }
    const once = mergePersistedState(null, local)
    const twice = mergePersistedState(once, local)
    expect(twice).toEqual(once)
  })
})
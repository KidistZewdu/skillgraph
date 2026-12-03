import { DEFAULT_STATE, SAMPLE_PROFILE } from '../defaults.js'
import { mergePersonalCertificates } from './mergePersonalCertificates.js'
import { mergeProjectTracking } from './mergeProjectTracking.js'
import type { AppPersistedState, CareerId, UserProfile } from '../types/state.js'

function unionUnique(a: string[], b: string[]): string[] {
  return [...new Set([...a, ...b])]
}

function mergeChecklistOverrides(
  server: Partial<Record<CareerId, string[]>>,
  local: Partial<Record<CareerId, string[]>>,
): Partial<Record<CareerId, string[]>> {
  const careers = new Set([
    ...Object.keys(server ?? {}),
    ...Object.keys(local ?? {}),
  ]) as Set<CareerId>
  const out: Partial<Record<CareerId, string[]>> = {}
  for (const careerId of careers) {
    out[careerId] = unionUnique(server[careerId] ?? [], local[careerId] ?? [])
  }
  return out
}

function isDefaultProfileField(
  key: keyof UserProfile,
  value: string | number,
): boolean {
  const sample = SAMPLE_PROFILE[key]
  return value === sample
}

function pickProfileField(
  key: keyof UserProfile,
  serverVal: UserProfile[keyof UserProfile],
  localVal: UserProfile[keyof UserProfile],
): UserProfile[keyof UserProfile] {
  if (localVal === serverVal) return serverVal
  const localCustom = !isDefaultProfileField(key, localVal)
  const serverCustom = !isDefaultProfileField(key, serverVal)
  if (localCustom) return localVal
  if (serverCustom) return serverVal
  return serverVal
}

function mergeProfile(server: UserProfile, local: UserProfile): UserProfile {
  return {
    name: pickProfileField('name', server.name, local.name) as string,
    email: pickProfileField('email', server.email, local.email) as string,
    title: pickProfileField('title', server.title, local.title) as string,
    bio: pickProfileField('bio', server.bio, local.bio) as string,
    location: pickProfileField('location', server.location, local.location) as string,
    yearsExperience: pickProfileField(
      'yearsExperience',
      server.yearsExperience,
      local.yearsExperience,
    ) as number,
    linkedin: pickProfileField('linkedin', server.linkedin, local.linkedin) as string,
    github: pickProfileField('github', server.github, local.github) as string,
  }
}

/** Union merge that preserves progress from both browser and database (idempotent). */
export function mergePersistedState(
  server: AppPersistedState | null,
  local: AppPersistedState,
): AppPersistedState {
  if (!server) {
    return {
      ...structuredClone(local),
      projectTracking: local.projectTracking ?? {},
      personalCertificates: local.personalCertificates ?? [],
    }
  }

  return {
    profile: mergeProfile(server.profile, local.profile),
    userSkills: unionUnique(server.userSkills, local.userSkills),
    targetCareer: local.targetCareer ?? server.targetCareer,
    careerChecklistOverrides: mergeChecklistOverrides(
      server.careerChecklistOverrides,
      local.careerChecklistOverrides,
    ),
    completedTaskIds: unionUnique(server.completedTaskIds, local.completedTaskIds),
    earnedCertificateIds: unionUnique(
      server.earnedCertificateIds,
      local.earnedCertificateIds,
    ),
    theme: local.theme ?? server.theme,
    sidebarCollapsed: local.sidebarCollapsed,
    projectTracking: mergeProjectTracking(
      server.projectTracking ?? {},
      local.projectTracking ?? {},
    ),
    personalCertificates: mergePersonalCertificates(
      server.personalCertificates ?? [],
      local.personalCertificates ?? [],
    ),
  }
}

export function stateDiffers(a: AppPersistedState, b: AppPersistedState): boolean {
  return JSON.stringify(a) !== JSON.stringify(b)
}

export function isLikelyFreshInstall(state: AppPersistedState): boolean {
  return (
    JSON.stringify(state) === JSON.stringify(DEFAULT_STATE) ||
    (state.userSkills.length === DEFAULT_STATE.userSkills.length &&
      state.completedTaskIds.length === 0 &&
      state.profile.name === DEFAULT_STATE.profile.name)
  )
}
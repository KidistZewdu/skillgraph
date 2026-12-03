export const CAREER_IDS = [
  'frontend-developer',
  'backend-developer',
  'full-stack-developer',
  'cybersecurity-analyst',
  'cloud-engineer',
  'ai-ml-engineer',
  'devops-engineer',
] as const

export type CareerId = (typeof CAREER_IDS)[number]

export type ThemeMode = 'light' | 'dark' | 'system'

export type ProjectStatus = 'not_started' | 'in_progress' | 'completed'

export interface ProjectTrackEntry {
  projectId: string
  status: ProjectStatus
  notes: string
  githubUrl: string
  demoUrl: string
  updatedAt: string
}

export interface PersonalCertificate {
  id: string
  name: string
  issuer: string
  issuedAt: string
  credentialUrl: string
  updatedAt: string
}

export interface UserProfile {
  name: string
  email: string
  title: string
  bio: string
  location: string
  yearsExperience: number
  linkedin: string
  github: string
}

export interface AppPersistedState {
  profile: UserProfile
  userSkills: string[]
  targetCareer: CareerId | null
  careerChecklistOverrides: Partial<Record<CareerId, string[]>>
  completedTaskIds: string[]
  earnedCertificateIds: string[]
  theme: ThemeMode
  sidebarCollapsed: boolean
  projectTracking: Record<string, ProjectTrackEntry>
  personalCertificates: PersonalCertificate[]
}

export interface StateResponse {
  state: AppPersistedState
  updatedAt: string
}
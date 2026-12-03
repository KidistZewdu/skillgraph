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

export interface CareerMeta {
  id: CareerId
  label: string
  description: string
  icon: string
}

export interface Skill {
  id: string
  name: string
  category: string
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

export interface LearningTask {
  id: string
  careerId: CareerId
  title: string
  description: string
  relatedSkillIds: string[]
  estimatedHours: number
  order: number
}

export interface PortfolioProject {
  id: string
  careerId: CareerId
  title: string
  description: string
  difficulty: 'beginner' | 'intermediate' | 'advanced'
  relatedSkillIds: string[]
  tags: string[]
}

export interface LearningResource {
  id: string
  title: string
  type: 'course' | 'article' | 'video' | 'book' | 'documentation'
  url: string
  provider: string
  careerIds: CareerId[]
  skillIds: string[]
  free: boolean
  /** Curated rule-based listing — not AI recommendations */
  curation?: 'rule_based'
}

export interface Certificate {
  id: string
  name: string
  issuer: string
  issuedAt: string
  credentialId: string
  careerIds: CareerId[]
}

export type ThemeMode = 'light' | 'dark' | 'system'

export type ProjectStatus = 'not_started' | 'in_progress' | 'completed'

export const PROJECT_STATUSES: { id: ProjectStatus; label: string }[] = [
  { id: 'not_started', label: 'Not started' },
  { id: 'in_progress', label: 'In progress' },
  { id: 'completed', label: 'Completed' },
]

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

export interface AppPersistedState {
  profile: UserProfile
  userSkills: string[]
  targetCareer: CareerId | null
  /** User-edited required skill IDs per career */
  careerChecklistOverrides: Partial<Record<CareerId, string[]>>
  completedTaskIds: string[]
  earnedCertificateIds: string[]
  theme: ThemeMode
  sidebarCollapsed: boolean
  projectTracking: Record<string, ProjectTrackEntry>
  personalCertificates: PersonalCertificate[]
}

export interface GapAnalysisResult {
  required: Skill[]
  matched: Skill[]
  missing: Skill[]
  coveragePercent: number
  extraSkills: Skill[]
}
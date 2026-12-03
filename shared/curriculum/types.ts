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

export interface LearningTask {
  id: string
  careerId: CareerId
  title: string
  description: string
  relatedSkillIds: string[]
  estimatedHours: number
  order: number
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
  /** Curated / rule-based — not AI */
  curation: 'rule_based'
}
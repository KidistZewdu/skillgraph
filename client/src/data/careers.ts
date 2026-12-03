import type { CareerMeta } from '../types'

export const CAREERS: CareerMeta[] = [
  {
    id: 'frontend-developer',
    label: 'Frontend Developer',
    description: 'Build responsive, accessible web interfaces and client-side applications.',
    icon: 'layout',
  },
  {
    id: 'backend-developer',
    label: 'Backend Developer',
    description: 'Design APIs, services, and data layers that power applications.',
    icon: 'server',
  },
  {
    id: 'full-stack-developer',
    label: 'Full-Stack Developer',
    description: 'Ship features end-to-end across frontend, backend, and deployment.',
    icon: 'layers',
  },
  {
    id: 'cybersecurity-analyst',
    label: 'Cybersecurity Analyst',
    description: 'Protect systems, detect threats, and respond to security incidents.',
    icon: 'shield',
  },
  {
    id: 'cloud-engineer',
    label: 'Cloud Engineer',
    description: 'Architect and operate scalable infrastructure in the cloud.',
    icon: 'cloud',
  },
  {
    id: 'ai-ml-engineer',
    label: 'AI/ML Engineer',
    description: 'Build and deploy machine learning models and intelligent products.',
    icon: 'brain',
  },
  {
    id: 'devops-engineer',
    label: 'DevOps Engineer',
    description: 'Automate delivery, monitor production, and improve reliability.',
    icon: 'workflow',
  },
]

export { DEFAULT_CAREER_CHECKLISTS } from '../../../shared/curriculum/careers'

export const careerById = new Map(CAREERS.map((c) => [c.id, c]))
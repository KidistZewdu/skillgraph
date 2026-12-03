import type { Skill } from '../types'

/** Example skill catalog — your selections sync to SQLite (account or guest workspace). */
export const SKILL_CATALOG: Skill[] = [
  { id: 'html-css', name: 'HTML & CSS', category: 'Frontend' },
  { id: 'javascript', name: 'JavaScript', category: 'Frontend' },
  { id: 'typescript', name: 'TypeScript', category: 'Frontend' },
  { id: 'react', name: 'React', category: 'Frontend' },
  { id: 'vue', name: 'Vue.js', category: 'Frontend' },
  { id: 'angular', name: 'Angular', category: 'Frontend' },
  { id: 'tailwind', name: 'Tailwind CSS', category: 'Frontend' },
  { id: 'accessibility', name: 'Web Accessibility (WCAG)', category: 'Frontend' },
  { id: 'node', name: 'Node.js', category: 'Backend' },
  { id: 'python', name: 'Python', category: 'Backend' },
  { id: 'java', name: 'Java', category: 'Backend' },
  { id: 'csharp', name: 'C#', category: 'Backend' },
  { id: 'rest-api', name: 'REST APIs', category: 'Backend' },
  { id: 'graphql', name: 'GraphQL', category: 'Backend' },
  { id: 'sql', name: 'SQL', category: 'Database' },
  { id: 'nosql', name: 'NoSQL (MongoDB)', category: 'Database' },
  { id: 'postgres', name: 'PostgreSQL', category: 'Database' },
  { id: 'redis', name: 'Redis', category: 'Database' },
  { id: 'docker', name: 'Docker', category: 'DevOps' },
  { id: 'kubernetes', name: 'Kubernetes', category: 'DevOps' },
  { id: 'cicd', name: 'CI/CD Pipelines', category: 'DevOps' },
  { id: 'terraform', name: 'Terraform', category: 'Cloud' },
  { id: 'aws', name: 'AWS', category: 'Cloud' },
  { id: 'azure', name: 'Microsoft Azure', category: 'Cloud' },
  { id: 'gcp', name: 'Google Cloud', category: 'Cloud' },
  { id: 'linux', name: 'Linux Administration', category: 'DevOps' },
  { id: 'networking', name: 'Computer Networking', category: 'Security' },
  { id: 'security-fundamentals', name: 'Security Fundamentals', category: 'Security' },
  { id: 'siem', name: 'SIEM Tools', category: 'Security' },
  { id: 'pen-testing', name: 'Penetration Testing', category: 'Security' },
  { id: 'owasp', name: 'OWASP Top 10', category: 'Security' },
  { id: 'ml-fundamentals', name: 'Machine Learning Fundamentals', category: 'AI/ML' },
  { id: 'deep-learning', name: 'Deep Learning', category: 'AI/ML' },
  { id: 'nlp', name: 'Natural Language Processing', category: 'AI/ML' },
  { id: 'data-analysis', name: 'Data Analysis', category: 'AI/ML' },
  { id: 'pytorch', name: 'PyTorch', category: 'AI/ML' },
  { id: 'tensorflow', name: 'TensorFlow', category: 'AI/ML' },
  { id: 'git', name: 'Git & Version Control', category: 'Core' },
  { id: 'agile', name: 'Agile / Scrum', category: 'Core' },
  { id: 'testing', name: 'Automated Testing', category: 'Core' },
  { id: 'system-design', name: 'System Design', category: 'Core' },
]

export const skillById = new Map(SKILL_CATALOG.map((s) => [s.id, s]))

export function getSkillsByIds(ids: string[]): Skill[] {
  return ids
    .map((id) => skillById.get(id))
    .filter((s): s is Skill => Boolean(s))
}
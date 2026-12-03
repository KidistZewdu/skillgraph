export type MatchRule = 'catalog_name' | 'alias' | 'id_token'

export interface SkillLike {
  id: string
  name: string
  category: string
}

export interface SkillSuggestion {
  skillId: string
  name: string
  category: string
  matchedTerms: string[]
  rules: MatchRule[]
  /** Always rule-based — not AI */
  method: 'rule_based'
}

/** Extra terms per catalog skill id (rule-based only) */
export const SKILL_ALIASES: Record<string, string[]> = {
  'html-css': ['html5', 'css3', 'html/css', 'semantic html'],
  javascript: ['javascript', 'ecmascript', 'es6', 'es2015', 'nodejs', 'node.js'],
  typescript: ['typescript', 'ts'],
  react: ['react.js', 'reactjs', 'react native'],
  vue: ['vue.js', 'vuejs', 'vue 3'],
  angular: ['angularjs', 'angular 2'],
  tailwind: ['tailwindcss', 'tailwind css'],
  accessibility: ['wcag', 'a11y', 'screen reader', 'aria'],
  node: ['node.js', 'nodejs', 'express.js', 'expressjs'],
  python: ['python3', 'django', 'flask', 'fastapi'],
  java: ['spring boot', 'spring framework', 'jvm'],
  csharp: ['c#', '.net', 'dotnet', 'asp.net'],
  'rest-api': ['rest api', 'restful', 'http api'],
  graphql: ['graphql', 'apollo graphql'],
  sql: ['sql queries', 't-sql', 'pl/sql'],
  nosql: ['mongodb', 'mongo db', 'document database'],
  postgres: ['postgresql', 'postgres'],
  redis: ['redis cache', 'redis server'],
  docker: ['docker compose', 'dockerfile', 'containers'],
  kubernetes: ['kubernetes', 'k8s', 'helm charts'],
  cicd: ['ci/cd', 'cicd', 'github actions', 'jenkins', 'gitlab ci'],
  terraform: ['terraform', 'hashicorp terraform'],
  aws: ['amazon web services', 'aws ec2', 'aws lambda', 'amazon s3'],
  azure: ['microsoft azure', 'azure devops'],
  gcp: ['google cloud', 'google cloud platform', 'gcp'],
  linux: ['ubuntu', 'bash scripting', 'shell scripting'],
  networking: ['tcp/ip', 'dns', 'firewall', 'vpn'],
  'security-fundamentals': ['infosec', 'information security', 'cyber security'],
  siem: ['splunk', 'sentinel siem', 'qradar'],
  'pen-testing': ['penetration test', 'pentest', 'ethical hacking'],
  owasp: ['owasp', 'web application security'],
  'ml-fundamentals': ['machine learning', 'supervised learning', 'scikit-learn'],
  'deep-learning': ['deep learning', 'neural network', 'neural networks'],
  nlp: ['natural language processing', 'nlp', 'text classification'],
  'data-analysis': ['data analysis', 'pandas', 'numpy', 'data visualization'],
  pytorch: ['pytorch', 'torch'],
  tensorflow: ['tensorflow', 'keras'],
  git: ['git', 'github', 'gitlab', 'bitbucket'],
  agile: ['agile', 'scrum', 'kanban', 'sprint planning'],
  testing: ['unit testing', 'jest', 'cypress', 'playwright', 'test automation'],
  'system-design': ['system design', 'microservices', 'distributed systems'],
}

const SHORT_TERMS = new Set(['sql', 'aws', 'gcp', 'css', 'git', 'nlp', 'k8s'])

function escapeRegExp(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function termPattern(term: string): RegExp {
  const trimmed = term.trim()
  if (!trimmed) return /$^/
  const escaped = escapeRegExp(trimmed).replace(/\s+/g, '\\s+')
  if (SHORT_TERMS.has(trimmed.toLowerCase()) || trimmed.length <= 3) {
    return new RegExp(`(?:^|[^a-z0-9_])${escaped}(?:[^a-z0-9_]|$)`, 'i')
  }
  if (trimmed.toLowerCase() === 'java') {
    return /\bjava\b(?!script)/i
  }
  if (trimmed.includes('/')) {
    return new RegExp(escaped.replace(/\\\//g, '/'), 'i')
  }
  return new RegExp(`\\b${escaped}\\b`, 'i')
}

function termsForSkill(skill: SkillLike): { term: string; rule: MatchRule }[] {
  const out: { term: string; rule: MatchRule }[] = []
  const nameParts = skill.name
    .replace(/\([^)]*\)/g, '')
    .split(/[,&/]/)
    .map((s) => s.trim())
    .filter((part) => part.length > 1)
  for (const part of nameParts) {
    out.push({ term: part, rule: 'catalog_name' })
  }
  if (skill.name.length > 1) {
    out.push({ term: skill.name.replace(/\([^)]*\)/g, '').trim(), rule: 'catalog_name' })
  }
  for (const alias of SKILL_ALIASES[skill.id] ?? []) {
    out.push({ term: alias, rule: 'alias' })
  }
  const fromId = skill.id.replace(/-/g, ' ')
  if (fromId.length > 2) {
    out.push({ term: fromId, rule: 'id_token' })
  }
  return out
}

/**
 * Rule-based skill suggestions from résumé text (clearly not AI).
 * Scans for catalog names, aliases, and id tokens with word-boundary style checks.
 */
export function suggestSkillsFromText(text: string, catalog: SkillLike[]): SkillSuggestion[] {
  const normalized = text.replace(/\s+/g, ' ').trim()
  if (!normalized) return []

  const suggestions: SkillSuggestion[] = []

  for (const skill of catalog) {
    const matchedTerms: string[] = []
    const rules = new Set<MatchRule>()
    for (const { term, rule } of termsForSkill(skill)) {
      if (termPattern(term).test(normalized)) {
        matchedTerms.push(term)
        rules.add(rule)
      }
    }
    if (matchedTerms.length > 0) {
      suggestions.push({
        skillId: skill.id,
        name: skill.name,
        category: skill.category,
        matchedTerms: [...new Set(matchedTerms)],
        rules: [...rules],
        method: 'rule_based',
      })
    }
  }

  return suggestions.sort((a, b) => {
    if (a.category !== b.category) return a.category.localeCompare(b.category)
    return a.name.localeCompare(b.name)
  })
}
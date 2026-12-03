import { describe, expect, it } from 'vitest'
import { suggestSkillsFromText } from '../src/lib/skillMatcher.js'

const miniCatalog = [
  { id: 'javascript', name: 'JavaScript', category: 'Frontend' },
  { id: 'react', name: 'React', category: 'Frontend' },
  { id: 'java', name: 'Java', category: 'Backend' },
  { id: 'docker', name: 'Docker', category: 'DevOps' },
  { id: 'aws', name: 'AWS', category: 'Cloud' },
]

describe('suggestSkillsFromText', () => {
  it('suggests skills using rule-based phrase matching', () => {
    const text = `
      EXPERIENCE
      Built React dashboards and Node.js APIs. Deployed with Docker on AWS.
      Comfortable with JavaScript (ES6) and unit testing with Jest.
    `
    const result = suggestSkillsFromText(text, miniCatalog)
    const ids = result.map((r) => r.skillId)
    expect(ids).toContain('javascript')
    expect(ids).toContain('react')
    expect(ids).toContain('docker')
    expect(ids).toContain('aws')
    expect(result.every((r) => r.method === 'rule_based')).toBe(true)
  })

  it('does not treat JavaScript as Java only', () => {
    const text = 'Senior JavaScript engineer shipping frontend features.'
    const result = suggestSkillsFromText(text, miniCatalog)
    expect(result.map((r) => r.skillId)).toContain('javascript')
    expect(result.map((r) => r.skillId)).not.toContain('java')
  })

  it('returns empty for blank text', () => {
    expect(suggestSkillsFromText('   \n', miniCatalog)).toEqual([])
  })
})
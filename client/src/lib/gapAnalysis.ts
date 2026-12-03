import { getSkillsByIds } from '../data/skills'
import type { GapAnalysisResult } from '../types'

export function analyzeGaps(
  requiredSkillIds: string[],
  userSkillIds: string[],
): GapAnalysisResult {
  const requiredSet = new Set(requiredSkillIds)
  const userSet = new Set(userSkillIds)

  const matchedIds = requiredSkillIds.filter((id) => userSet.has(id))
  const missingIds = requiredSkillIds.filter((id) => !userSet.has(id))
  const extraIds = userSkillIds.filter((id) => !requiredSet.has(id))

  const required = getSkillsByIds(requiredSkillIds)
  const matched = getSkillsByIds(matchedIds)
  const missing = getSkillsByIds(missingIds)
  const extraSkills = getSkillsByIds(extraIds)

  const coveragePercent =
    requiredSkillIds.length === 0
      ? 0
      : Math.round((matchedIds.length / requiredSkillIds.length) * 100)

  return {
    required,
    matched,
    missing,
    extraSkills,
    coveragePercent,
  }
}
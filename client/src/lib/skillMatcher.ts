import { SKILL_CATALOG } from '../data/skills'
import {
  suggestSkillsFromText as suggestCore,
  type SkillSuggestion,
} from './skillMatcherCore'

export type { SkillSuggestion, MatchRule } from './skillMatcherCore'

export function suggestSkillsFromResumeText(text: string): SkillSuggestion[] {
  return suggestCore(text, SKILL_CATALOG)
}
import type { LearningResource } from '../types'
import { LEARNING_RESOURCES as SHARED_RESOURCES } from '../../../shared/curriculum/resources'

/** Curated free-friendly learning resources — rule-based catalog (not AI). */
export const LEARNING_RESOURCES: LearningResource[] = SHARED_RESOURCES.map((r) => ({
  ...r,
  curation: 'rule_based' as const,
}))
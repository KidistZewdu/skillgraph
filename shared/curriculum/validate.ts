import { DEFAULT_CAREER_CHECKLISTS } from './careers.js'
import type { CareerId, LearningResource, LearningTask } from './types.js'
import { CAREER_IDS } from './types.js'

export function skillsMissingTaskCoverage(
  careerId: CareerId,
  tasks: LearningTask[],
): string[] {
  const checklist = DEFAULT_CAREER_CHECKLISTS[careerId]
  const careerTasks = tasks.filter((t) => t.careerId === careerId)
  return checklist.filter(
    (skillId) =>
      !careerTasks.some((t) => t.relatedSkillIds.includes(skillId)),
  )
}

export function skillsMissingResourceCoverage(
  careerId: CareerId,
  resources: LearningResource[],
): string[] {
  const checklist = DEFAULT_CAREER_CHECKLISTS[careerId]
  return checklist.filter(
    (skillId) =>
      !resources.some(
        (r) => r.careerIds.includes(careerId) && r.skillIds.includes(skillId),
      ),
  )
}

export function validateFullCurriculum(
  tasks: LearningTask[],
  resources: LearningResource[],
): { ok: boolean; taskGaps: Record<string, string[]>; resourceGaps: Record<string, string[]> } {
  const taskGaps: Record<string, string[]> = {}
  const resourceGaps: Record<string, string[]> = {}
  for (const careerId of CAREER_IDS) {
    taskGaps[careerId] = skillsMissingTaskCoverage(careerId, tasks)
    resourceGaps[careerId] = skillsMissingResourceCoverage(careerId, resources)
  }
  const ok = Object.values(taskGaps).every((g) => g.length === 0) &&
    Object.values(resourceGaps).every((g) => g.length === 0)
  return { ok, taskGaps, resourceGaps }
}
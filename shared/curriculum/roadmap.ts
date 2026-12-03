import type { CareerId, LearningTask } from './types.js'

export interface RoadmapItem extends LearningTask {
  prioritized: boolean
  relevanceScore: number
}

/** Rule-based prioritization: tasks tied to missing checklist skills surface first. */
export function generateRoadmap(
  careerId: CareerId,
  tasks: LearningTask[],
  userSkillIds: string[],
  completedTaskIds: string[],
): RoadmapItem[] {
  const userSet = new Set(userSkillIds)
  const doneSet = new Set(completedTaskIds)

  return tasks
    .filter((t) => t.careerId === careerId)
    .filter((task) => !doneSet.has(task.id))
    .map((task) => {
      const missingRelated = task.relatedSkillIds.filter((id) => !userSet.has(id))
      const relevanceScore = missingRelated.length
      return {
        ...task,
        prioritized: relevanceScore > 0,
        relevanceScore,
      }
    })
    .sort((a, b) => {
      if (b.relevanceScore !== a.relevanceScore) return b.relevanceScore - a.relevanceScore
      return a.order - b.order
    })
}

export function tasksForCareer(careerId: CareerId, tasks: LearningTask[]): LearningTask[] {
  return tasks.filter((t) => t.careerId === careerId).sort((a, b) => a.order - b.order)
}
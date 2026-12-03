import { LEARNING_TASKS, tasksForCareer } from '../data/learningTasks'
import {
  generateRoadmap as generateRoadmapCore,
  type RoadmapItem,
} from '../../../shared/curriculum/roadmap'
import type { CareerId, LearningTask } from '../types'

export type { RoadmapItem }

/** Rule-based roadmap: prioritize tasks linked to skills you have not selected yet. */
export function generateRoadmap(
  careerId: CareerId,
  userSkillIds: string[],
  completedTaskIds: string[],
): RoadmapItem[] {
  return generateRoadmapCore(
    careerId,
    LEARNING_TASKS,
    userSkillIds,
    completedTaskIds,
  )
}

export function roadmapProgress(
  careerId: CareerId,
  completedTaskIds: string[],
): { completed: number; total: number; percent: number } {
  const all = tasksForCareer(careerId)
  const completed = all.filter((t) => completedTaskIds.includes(t.id)).length
  const total = all.length
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100)
  return { completed, total, percent }
}

export function allTasksForCareer(careerId: CareerId): LearningTask[] {
  return tasksForCareer(careerId)
}
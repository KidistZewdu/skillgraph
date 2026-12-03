import { PORTFOLIO_PROJECTS } from '../data/projects'
import type { CareerId, ProjectStatus, ProjectTrackEntry } from '../types'

export interface ProjectProgressSummary {
  total: number
  notStarted: number
  inProgress: number
  completed: number
  percentCompleted: number
}

export function statusForProject(
  tracking: Record<string, ProjectTrackEntry>,
  projectId: string,
): ProjectStatus {
  return tracking[projectId]?.status ?? 'not_started'
}

export function computeProjectProgress(
  targetCareer: CareerId | null,
  tracking: Record<string, ProjectTrackEntry>,
): ProjectProgressSummary {
  const projects = targetCareer
    ? PORTFOLIO_PROJECTS.filter((p) => p.careerId === targetCareer)
    : []
  let notStarted = 0
  let inProgress = 0
  let completed = 0
  for (const p of projects) {
    const status = statusForProject(tracking, p.id)
    if (status === 'completed') completed += 1
    else if (status === 'in_progress') inProgress += 1
    else notStarted += 1
  }
  const total = projects.length
  const percentCompleted = total === 0 ? 0 : Math.round((completed / total) * 100)
  return { total, notStarted, inProgress, completed, percentCompleted }
}
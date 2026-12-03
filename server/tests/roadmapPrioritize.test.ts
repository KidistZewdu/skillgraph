import { describe, expect, it } from 'vitest'
import { generateRoadmap } from '../../shared/curriculum/roadmap.ts'
import { LEARNING_TASKS } from '../../shared/curriculum/learningTasks.ts'

describe('rule-based roadmap prioritization', () => {
  it('surfaces tasks for missing skills before mastered ones', () => {
    const roadmap = generateRoadmap(
      'frontend-developer',
      LEARNING_TASKS,
      ['html-css', 'git'],
      [],
    )
    expect(roadmap.length).toBeGreaterThan(0)
    const first = roadmap[0]
    expect(first.prioritized).toBe(true)
    expect(first.relevanceScore).toBeGreaterThan(0)
  })

  it('preserves completed tasks outside active roadmap', () => {
    const roadmap = generateRoadmap(
      'backend-developer',
      LEARNING_TASKS,
      [],
      ['task-be-1', 'task-be-2'],
    )
    const ids = roadmap.map((t) => t.id)
    expect(ids).not.toContain('task-be-1')
    expect(ids).not.toContain('task-be-2')
  })
})
import { describe, expect, it } from 'vitest'
import { validateFullCurriculum } from '../../shared/curriculum/validate.ts'
import { LEARNING_TASKS } from '../../shared/curriculum/learningTasks.ts'
import { LEARNING_RESOURCES } from '../../shared/curriculum/resources.ts'
import { CAREER_IDS } from '../../shared/curriculum/types.ts'

describe('curriculum coverage (7 careers)', () => {
  it('maps every default checklist skill to learning tasks and resources', () => {
    const report = validateFullCurriculum(LEARNING_TASKS, LEARNING_RESOURCES)
    if (!report.ok) {
      console.error(report.taskGaps, report.resourceGaps)
    }
    expect(report.ok).toBe(true)
    for (const careerId of CAREER_IDS) {
      expect(report.taskGaps[careerId]).toEqual([])
      expect(report.resourceGaps[careerId]).toEqual([])
    }
  })

  it('has expanded roadmaps for all careers', () => {
    for (const careerId of CAREER_IDS) {
      const count = LEARNING_TASKS.filter((t) => t.careerId === careerId).length
      expect(count).toBeGreaterThanOrEqual(6)
    }
  })
})
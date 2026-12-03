import { AlertCircle, Target } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { careerById } from '../data/careers'
import { SKILL_CATALOG } from '../data/skills'
import { DEFAULT_CAREER_CHECKLISTS } from '../data/careers'
import { PageHeader } from '../components/ui/PageHeader'
import { SampleDataBanner } from '../components/ui/SampleDataBanner'
import { Card, CardBody, CardHeader } from '../components/ui/Card'
import { ProgressBar } from '../components/ui/ProgressBar'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'

export function GapAnalysis() {
  const { state, gap, checklist, toggleChecklistSkill, setCareerChecklist } = useApp()
  const career = state.targetCareer ? careerById.get(state.targetCareer) : null

  const resetChecklist = () => {
    if (!state.targetCareer) return
    setCareerChecklist(state.targetCareer, [...DEFAULT_CAREER_CHECKLISTS[state.targetCareer]])
  }

  return (
    <>
      <PageHeader
        title="Skill Gap Analysis"
        subtitle="Compare your skills against an editable checklist for your target role."
        action={
          career ? (
            <Button variant="secondary" onClick={resetChecklist}>
              Reset checklist to defaults
            </Button>
          ) : undefined
        }
      />
      <SampleDataBanner message="Career checklists are example templates — toggle items to customize requirements." />

      {!career || !gap ? (
        <EmptyState
          icon={Target}
          title="Select a target career first"
          description="Pick a role on the Skills Assessment page to analyze matched and missing skills."
          action={
            <Link to="/skills">
              <Button>Select career & skills</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-6">
          <Card>
            <CardHeader title={`Coverage for ${career.label}`} />
            <CardBody className="space-y-4">
              <ProgressBar value={gap.coveragePercent} label="Dynamic checklist coverage" />
              <div className="flex flex-wrap gap-4 text-sm">
                <span className="text-emerald-600 dark:text-emerald-400">Matched: {gap.matched.length}</span>
                <span className="text-amber-600 dark:text-amber-400">Missing: {gap.missing.length}</span>
                <span className="text-slate-500">Required: {gap.required.length}</span>
              </div>
            </CardBody>
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            <SkillList title="Matched skills" skills={gap.matched} tone="success" empty="None yet — add skills in assessment." />
            <SkillList title="Missing skills" skills={gap.missing} tone="warning" empty="Great — no gaps for this checklist!" />
          </div>

          <Card>
            <CardHeader
              title="Editable career checklist"
              description="Toggle skills required for this role. Coverage recalculates instantly."
            />
            <CardBody>
              <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {SKILL_CATALOG.map((skill) => {
                  const inList = checklist.includes(skill.id)
                  return (
                    <li key={skill.id}>
                      <button
                        type="button"
                        onClick={() => toggleChecklistSkill(career.id, skill.id)}
                        className={`w-full rounded-xl border px-3 py-2 text-left text-sm transition-premium ${
                          inList
                            ? 'border-brand-500 bg-brand-50 dark:bg-brand-500/10'
                            : 'border-slate-200 opacity-60 dark:border-slate-700'
                        }`}
                      >
                        {skill.name}
                      </button>
                    </li>
                  )
                })}
              </ul>
            </CardBody>
          </Card>

          {gap.extraSkills.length > 0 ? (
            <Card>
              <CardHeader title="Extra skills (beyond checklist)" />
              <CardBody className="flex flex-wrap gap-2">
                {gap.extraSkills.map((s) => (
                  <Badge key={s.id} tone="neutral">
                    {s.name}
                  </Badge>
                ))}
              </CardBody>
            </Card>
          ) : null}

          <div className="flex min-w-0 items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <p>
              Gap scores use your skills, checklist edits, and target career.{' '}
              <strong>Résumé import</strong> supports PDF/TXT extraction with rule-based skill suggestions (you confirm
              before saving). <strong>AI</strong> résumé parsing and automated career recommendations are{' '}
              <strong>planned</strong>, not available in this version.
            </p>
          </div>
        </div>
      )}
    </>
  )
}

function SkillList({
  title,
  skills,
  tone,
  empty,
}: {
  title: string
  skills: { id: string; name: string; category: string }[]
  tone: 'success' | 'warning'
  empty: string
}) {
  return (
    <Card>
      <CardHeader title={title} />
      <CardBody>
        {skills.length === 0 ? (
          <p className="text-sm text-slate-500">{empty}</p>
        ) : (
          <ul className="space-y-2">
            {skills.map((s) => (
              <li key={s.id} className="flex min-w-0 items-center justify-between gap-2 text-sm">
                <span className="min-w-0 truncate">{s.name}</span>
                <Badge tone={tone === 'success' ? 'success' : 'warning'} className="shrink-0">
                  {s.category}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </CardBody>
    </Card>
  )
}
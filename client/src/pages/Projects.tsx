import { ExternalLink, FolderKanban } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useMemo } from 'react'
import { useApp } from '../context/AppContext'
import { PORTFOLIO_PROJECTS } from '../data/projects'
import { careerById } from '../data/careers'
import { getSkillsByIds } from '../data/skills'
import { PageHeader } from '../components/ui/PageHeader'
import { SampleDataBanner } from '../components/ui/SampleDataBanner'
import { Card, CardBody } from '../components/ui/Card'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { ProjectTrackEditor } from '../components/projects/ProjectTrackEditor'
import { statusForProject } from '../lib/projectProgress'
import { PROJECT_STATUSES } from '../types'

const difficultyTone = {
  beginner: 'success' as const,
  intermediate: 'warning' as const,
  advanced: 'purple' as const,
}

export function Projects() {
  const { state, gap } = useApp()
  const career = state.targetCareer ? careerById.get(state.targetCareer) : null

  const projects = useMemo(() => {
    if (!state.targetCareer) return []
    const missing = new Set(gap?.missing.map((s) => s.id) ?? [])
    return PORTFOLIO_PROJECTS.filter((p) => p.careerId === state.targetCareer).sort((a, b) => {
      const scoreA = a.relatedSkillIds.filter((id) => missing.has(id)).length
      const scoreB = b.relatedSkillIds.filter((id) => missing.has(id)).length
      return scoreB - scoreA
    })
  }, [state.targetCareer, gap])

  return (
    <>
      <PageHeader
        title="Recommended Projects"
        subtitle="Example briefs plus your status, notes, and links — saved per account in SQLite."
      />
      <SampleDataBanner message="Project descriptions are example briefs (not client work). Your status, notes, GitHub, and demo URLs are your own data." />

      {!career ? (
        <EmptyState
          icon={FolderKanban}
          title="Select a career for recommendations"
          description="Projects are filtered by your target role and prioritized by missing skills."
          action={
            <Link to="/skills">
              <Button>Pick a career</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {projects.map((project) => {
            const skills = getSkillsByIds(project.relatedSkillIds)
            const status = statusForProject(state.projectTracking, project.id)
            const statusLabel = PROJECT_STATUSES.find((s) => s.id === status)?.label
            const track = state.projectTracking[project.id]

            return (
              <Card key={project.id}>
                <CardBody className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                      {project.title}
                    </h3>
                    <Badge tone="neutral">Example brief</Badge>
                    <Badge tone={difficultyTone[project.difficulty]}>{project.difficulty}</Badge>
                    <Badge tone={status === 'completed' ? 'success' : status === 'in_progress' ? 'warning' : 'neutral'}>
                      {statusLabel}
                    </Badge>
                  </div>
                  <p className="text-sm text-slate-500">{project.description}</p>
                  <div className="flex flex-wrap gap-1">
                    {project.tags.map((t) => (
                      <Badge key={t} tone="brand">
                        {t}
                      </Badge>
                    ))}
                  </div>
                  <p className="text-xs text-slate-400">Builds skills: {skills.map((s) => s.name).join(', ')}</p>

                  <div className="flex flex-wrap gap-3">
                    {track?.githubUrl ? (
                      <a
                        href={track.githubUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex max-w-full items-center gap-1 break-all text-sm text-brand-600 dark:text-brand-300"
                      >
                        GitHub <ExternalLink className="h-3 w-3 shrink-0" />
                      </a>
                    ) : null}
                    {track?.demoUrl ? (
                      <a
                        href={track.demoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex max-w-full items-center gap-1 break-all text-sm text-brand-600 dark:text-brand-300"
                      >
                        Demo <ExternalLink className="h-3 w-3 shrink-0" />
                      </a>
                    ) : null}
                  </div>

                  <ProjectTrackEditor project={project} />
                </CardBody>
              </Card>
            )
          })}
        </div>
      )}
    </>
  )
}
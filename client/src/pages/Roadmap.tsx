import { CheckCircle2, Circle, Route } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { careerById } from '../data/careers'
import { tasksForCareer } from '../data/learningTasks'
import { PageHeader } from '../components/ui/PageHeader'
import { SampleDataBanner } from '../components/ui/SampleDataBanner'
import { Card, CardBody, CardHeader } from '../components/ui/Card'
import { ProgressBar } from '../components/ui/ProgressBar'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'

export function Roadmap() {
  const { state, roadmap, taskProgress, toggleTaskComplete } = useApp()
  const career = state.targetCareer ? careerById.get(state.targetCareer) : null
  const allTasks = career ? tasksForCareer(career.id) : []

  return (
    <>
      <PageHeader
        title="Career Roadmap"
        subtitle="Rule-based prioritization: tasks for missing checklist skills appear first. Completed tasks stay saved in your account."
      />
      <SampleDataBanner message="Example roadmap tasks and sort order use rule-based missing-skill matching (not AI-generated)." />

      {!career ? (
        <EmptyState
          icon={Route}
          title="No roadmap without a target career"
          description="Choose a career to generate an ordered learning path."
          action={
            <Link to="/skills">
              <Button>Choose career</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-6">
          <Card>
            <CardHeader title="Progress tracker" description={career.label} />
            <CardBody className="space-y-4">
              <ProgressBar value={taskProgress.percent} label={`${taskProgress.completed} of ${taskProgress.total} tasks`} />
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Active learning tasks" description="Prioritized items appear first" />
            <CardBody className="space-y-4">
              {roadmap.length === 0 ? (
                <p className="text-sm text-slate-500">All tasks complete for this career template. Great work!</p>
              ) : (
                roadmap.map((task) => (
                  <article
                    key={task.id}
                    className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700 sm:flex-row sm:items-start sm:justify-between"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-medium text-slate-900 dark:text-white">{task.title}</h3>
                        {task.prioritized ? <Badge tone="purple">Priority</Badge> : null}
                        <Badge tone="neutral">{task.estimatedHours}h</Badge>
                      </div>
                      <p className="mt-1 text-sm text-slate-500">{task.description}</p>
                    </div>
                    <Button variant="secondary" onClick={() => toggleTaskComplete(task.id)}>
                      Mark complete
                    </Button>
                  </article>
                ))
              )}
            </CardBody>
          </Card>

          {allTasks.some((t) => state.completedTaskIds.includes(t.id)) ? (
            <Card>
              <CardHeader title="Completed tasks" />
              <CardBody className="space-y-2">
                {allTasks
                  .filter((t) => state.completedTaskIds.includes(t.id))
                  .map((t) => (
                    <div key={t.id} className="flex items-center justify-between text-sm">
                      <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                        <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                        {t.title}
                      </span>
                      <Button variant="ghost" onClick={() => toggleTaskComplete(t.id)}>
                        Undo
                      </Button>
                    </div>
                  ))}
              </CardBody>
            </Card>
          ) : null}

          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900/50">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Timeline preview</p>
            <ol className="space-y-3">
              {allTasks.map((task, i) => {
                const done = state.completedTaskIds.includes(task.id)
                return (
                  <li key={task.id} className="flex gap-3 text-sm">
                    {done ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                    ) : (
                      <Circle className="h-5 w-5 text-slate-300" />
                    )}
                    <div>
                      <p className={done ? 'text-slate-400 line-through' : ''}>
                        Step {i + 1}: {task.title}
                      </p>
                    </div>
                  </li>
                )
              })}
            </ol>
          </div>
        </div>
      )}
    </>
  )
}
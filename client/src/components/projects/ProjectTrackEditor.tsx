import type { PortfolioProject, ProjectStatus } from '../../types'
import { PROJECT_STATUSES } from '../../types'
import { useApp } from '../../context/AppContext'
import { statusForProject } from '../../lib/projectProgress'
import { Badge } from '../ui/Badge'

const statusTone: Record<ProjectStatus, 'neutral' | 'warning' | 'success'> = {
  not_started: 'neutral',
  in_progress: 'warning',
  completed: 'success',
}

export function ProjectTrackEditor({ project }: { project: PortfolioProject }) {
  const { state, updateProjectTrack } = useApp()
  const entry = state.projectTracking[project.id]
  const status = statusForProject(state.projectTracking, project.id)

  return (
    <div className="mt-4 space-y-3 rounded-xl border border-slate-200 bg-slate-50/80 p-3 dark:border-slate-700 dark:bg-slate-900/40">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Your tracking
        </span>
        <Badge tone={statusTone[status]}>
          {PROJECT_STATUSES.find((s) => s.id === status)?.label ?? status}
        </Badge>
      </div>

      <div>
        <label className="text-xs text-slate-500">Status</label>
        <select
          className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm dark:border-slate-600 dark:bg-slate-900"
          value={status}
          onChange={(e) =>
            updateProjectTrack(project.id, { status: e.target.value as ProjectStatus })
          }
        >
          {PROJECT_STATUSES.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="text-xs text-slate-500">Notes</label>
        <textarea
          className="mt-1 w-full rounded-lg border border-slate-200 bg-white p-2 text-sm dark:border-slate-600 dark:bg-slate-900"
          rows={3}
          placeholder="Milestones, blockers, or ideas…"
          value={entry?.notes ?? ''}
          onChange={(e) => updateProjectTrack(project.id, { notes: e.target.value })}
        />
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        <FieldLabel text="GitHub URL (optional)">
          <input
            type="url"
            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm dark:border-slate-600 dark:bg-slate-900"
            placeholder="https://github.com/..."
            value={entry?.githubUrl ?? ''}
            onChange={(e) => updateProjectTrack(project.id, { githubUrl: e.target.value })}
          />
        </FieldLabel>
        <FieldLabel text="Demo URL (optional)">
          <input
            type="url"
            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm dark:border-slate-600 dark:bg-slate-900"
            placeholder="https://..."
            value={entry?.demoUrl ?? ''}
            onChange={(e) => updateProjectTrack(project.id, { demoUrl: e.target.value })}
          />
        </FieldLabel>
      </div>
    </div>
  )
}

function FieldLabel({ text, children }: { text: string; children: React.ReactNode }) {
  return (
    <label className="block text-xs text-slate-500">
      {text}
      {children}
    </label>
  )
}
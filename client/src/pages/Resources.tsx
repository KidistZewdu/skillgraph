import { BookOpen, ExternalLink } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useApp } from '../context/AppContext'
import { LEARNING_RESOURCES } from '../data/resources'
import { getSkillsByIds } from '../data/skills'
import { PageHeader } from '../components/ui/PageHeader'
import { SampleDataBanner } from '../components/ui/SampleDataBanner'
import { Card, CardBody } from '../components/ui/Card'
import { Badge } from '../components/ui/Badge'

export function Resources() {
  const { state, gap } = useApp()
  const [typeFilter, setTypeFilter] = useState<string>('all')

  const resources = useMemo(() => {
    let list = LEARNING_RESOURCES
    if (state.targetCareer) {
      list = list.filter((r) => r.careerIds.includes(state.targetCareer!))
    }
    if (typeFilter !== 'all') {
      list = list.filter((r) => r.type === typeFilter)
    }
    const missing = new Set(gap?.missing.map((s) => s.id) ?? [])
    return [...list].sort((a, b) => {
      const scoreA = a.skillIds.filter((id) => missing.has(id)).length
      const scoreB = b.skillIds.filter((id) => missing.has(id)).length
      return scoreB - scoreA
    })
  }, [state.targetCareer, typeFilter, gap])

  return (
    <>
      <PageHeader
        title="Learning Resources"
        subtitle="Curated catalog sorted by rule-based relevance to your missing skills (not AI)."
      />
      <SampleDataBanner message="Resources are hand-picked per career and skill. Sorting uses gap matching rules only." />

      <div className="mb-4 flex flex-wrap gap-2">
        {['all', 'course', 'article', 'video', 'book', 'documentation'].map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTypeFilter(t)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-premium ${
              typeFilter === t
                ? 'bg-brand-600 text-white'
                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {!state.targetCareer ? (
        <p className="mb-4 text-sm text-slate-500">
          <BookOpen className="mr-1 inline h-4 w-4" />
          No target career — showing the full catalog. Select a career to prioritize role-specific resources.
        </p>
      ) : null}

      <div className="grid gap-4">
        {resources.length === 0 ? (
          <p className="text-sm text-slate-500">No resources match this filter.</p>
        ) : (
          resources.map((res) => {
            const skills = getSkillsByIds(res.skillIds)
            return (
              <Card key={res.id}>
                <CardBody className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-medium text-slate-900 dark:text-white">{res.title}</h3>
                        <Badge tone="neutral">{res.type}</Badge>
                        {res.free ? <Badge tone="success">Free</Badge> : null}
                      </div>
                    <p className="break-words text-sm text-slate-500">
                      {res.provider} · Skills: {skills.map((s) => s.name).join(', ')}
                    </p>
                  </div>
                  <a
                    href={res.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl bg-brand-50 px-4 py-2 text-sm font-medium text-brand-700 transition-premium hover:bg-brand-100 dark:bg-brand-500/15 dark:text-brand-200"
                  >
                    Open <ExternalLink className="h-4 w-4" />
                  </a>
                </CardBody>
              </Card>
            )
          })
        )}
      </div>
    </>
  )
}
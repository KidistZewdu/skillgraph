import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, FileUp, Search } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { SKILL_CATALOG } from '../data/skills'
import { CareerSelector } from '../components/career/CareerSelector'
import { PageHeader } from '../components/ui/PageHeader'
import { SampleDataBanner } from '../components/ui/SampleDataBanner'
import { Card, CardBody, CardHeader } from '../components/ui/Card'
import type { CareerId } from '../types'

export function SkillsAssessment() {
  const { state, toggleUserSkill, setTargetCareer } = useApp()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<string>('All')

  const categories = useMemo(() => {
    const set = new Set(SKILL_CATALOG.map((s) => s.category))
    return ['All', ...Array.from(set).sort()]
  }, [])

  const filtered = SKILL_CATALOG.filter((s) => {
    const matchQuery =
      !query || s.name.toLowerCase().includes(query.toLowerCase()) || s.category.toLowerCase().includes(query.toLowerCase())
    const matchCat = category === 'All' || s.category === category
    return matchQuery && matchCat
  })

  return (
    <>
      <PageHeader
        title="Skills Assessment"
        subtitle="Select skills you already have and choose your target career path."
      />
      <SampleDataBanner />

      <Link
        to="/resume-import"
        className="mb-6 flex items-center gap-3 rounded-xl border border-brand-200 bg-brand-50/80 px-4 py-3 text-sm text-brand-900 transition-premium hover:border-brand-400 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-100"
      >
        <FileUp className="h-5 w-5 shrink-0" />
        Import PDF/TXT résumé for rule-based skill suggestions — you confirm before anything is saved.
      </Link>

      <div className="mb-8 space-y-3">
        <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-200">Target career</h2>
        <CareerSelector
          value={state.targetCareer}
          onChange={(id: CareerId) => setTargetCareer(id)}
        />
      </div>

      <Card>
        <CardHeader
          title="Your skills"
          description={`${state.userSkills.length} selected · checklist updates dynamically in Gap Analysis`}
        />
        <CardBody>
          <div className="mb-4 flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                placeholder="Search skills..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
            <select
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((skill) => {
              const selected = state.userSkills.includes(skill.id)
              return (
                <li key={skill.id}>
                  <button
                    type="button"
                    onClick={() => toggleUserSkill(skill.id)}
                    className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left text-sm transition-premium ${
                      selected
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-500/10'
                        : 'border-slate-200 hover:border-slate-300 dark:border-slate-700 dark:hover:border-slate-600'
                    }`}
                  >
                    <span>
                      <span className="font-medium text-slate-900 dark:text-slate-100">{skill.name}</span>
                      <span className="mt-0.5 block text-xs text-slate-500">{skill.category}</span>
                    </span>
                    {selected ? <Check className="h-4 w-4 text-brand-600" /> : null}
                  </button>
                </li>
              )
            })}
          </ul>
          {filtered.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">No skills match your search.</p>
          ) : null}
        </CardBody>
      </Card>
    </>
  )
}
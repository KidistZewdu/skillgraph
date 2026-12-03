import { CAREERS } from '../../data/careers'
import type { CareerId } from '../../types'

export function CareerSelector({
  value,
  onChange,
}: {
  value: CareerId | null
  onChange: (id: CareerId) => void
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {CAREERS.map((career) => {
        const selected = value === career.id
        return (
          <button
            key={career.id}
            type="button"
            onClick={() => onChange(career.id)}
            className={`rounded-2xl border p-4 text-left transition-premium ${
              selected
                ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-500/30 dark:bg-brand-500/10'
                : 'border-slate-200 bg-white hover:border-brand-300 dark:border-slate-700 dark:bg-slate-900/50 dark:hover:border-brand-500/50'
            }`}
          >
            <p className="font-medium text-slate-900 dark:text-white">{career.label}</p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{career.description}</p>
          </button>
        )
      })}
    </div>
  )
}
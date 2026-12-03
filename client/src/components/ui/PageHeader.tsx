import type { ReactNode } from 'react'

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string
  subtitle?: ReactNode
  action?: ReactNode
}) {
  return (
    <div className="mb-6 flex w-full min-w-0 max-w-full flex-wrap items-end justify-between gap-4">
      <div className="min-w-0 max-w-full flex-1">
        <h1 className="text-balance break-words text-2xl font-semibold tracking-tight text-slate-900 dark:text-white md:text-3xl">
          {title}
        </h1>
        {subtitle ? (
          <div className="mt-1 max-w-full break-words text-pretty text-sm text-slate-500 dark:text-slate-400 md:max-w-3xl">
            {subtitle}
          </div>
        ) : null}
      </div>
      {action ? (
        <div className="flex w-full min-w-0 flex-wrap gap-2 sm:w-auto sm:justify-end">{action}</div>
      ) : null}
    </div>
  )
}
import { Info } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { defaultExampleContentNotice, describeAccountSync } from '../../lib/syncMessaging'

export function SampleDataBanner({
  message,
  includeSyncHint = true,
}: {
  message?: string
  includeSyncHint?: boolean
}) {
  const { user, syncStatus } = useApp()

  let body: string
  if (message) {
    body = includeSyncHint ? `${message} ${describeAccountSync(user, syncStatus)}` : message
  } else {
    body = defaultExampleContentNotice(user, syncStatus)
  }

  return (
    <div className="mb-6 flex min-w-0 gap-3 rounded-xl border border-brand-200/80 bg-brand-50 px-4 py-3 text-sm text-brand-900 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-100">
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-600 dark:text-brand-300" aria-hidden />
      <p className="min-w-0 break-words text-pretty">{body}</p>
    </div>
  )
}
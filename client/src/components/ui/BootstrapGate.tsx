import { Outlet } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { useApp } from '../../context/AppContext'

export function BootstrapGate() {
  const { hydrated, syncStatus } = useApp()

  if (!hydrated) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-50 text-slate-600 dark:bg-slate-950 dark:text-slate-300">
        <Loader2 className="h-8 w-8 animate-spin text-brand-600" aria-hidden />
        <p className="text-sm font-medium">Loading your workspace…</p>
        <p className="text-xs text-slate-400">Merging browser data with your account when needed</p>
      </div>
    )
  }

  return (
    <>
      {syncStatus === 'offline' ? (
        <div
          className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100"
          role="status"
        >
          Offline — showing cached data. Changes will sync when the API is available.
        </div>
      ) : null}
      <Outlet />
    </>
  )
}
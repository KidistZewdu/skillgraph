import { useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { useApp } from '../../context/AppContext'
import { Header } from './Header'
import { Sidebar } from './Sidebar'
import { NAV_ITEMS } from './nav'
import { NavLink } from 'react-router-dom'
import { X } from 'lucide-react'

export function AppLayout() {
  const { state } = useApp()
  const [mobileOpen, setMobileOpen] = useState(false)
  const margin = state.sidebarCollapsed ? 'pl-0 lg:pl-[72px]' : 'pl-0 lg:pl-64'

  useEffect(() => {
    if (!mobileOpen) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [mobileOpen])

  return (
    <div className="min-h-screen overflow-x-clip bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Sidebar />
      <div className={`flex min-h-screen min-w-0 flex-col transition-premium ${margin}`}>
        <Header onMenuClick={() => setMobileOpen(true)} />
        <main className="min-w-0 max-w-full flex-1 overflow-x-hidden p-4 md:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <button
            type="button"
            className="absolute inset-0 bg-slate-900/50"
            aria-label="Close menu"
            onClick={() => setMobileOpen(false)}
          />
          <MobilePanel onClose={() => setMobileOpen(false)} />
        </div>
      ) : null}
    </div>
  )
}

function MobilePanel({ onClose }: { onClose: () => void }) {
  return (
    <div className="absolute left-0 top-0 flex h-full w-[min(18.5rem,100%)] max-w-[min(18.5rem,85vw)] flex-col overflow-hidden bg-white shadow-xl dark:bg-slate-950">
      <div className="flex shrink-0 items-center justify-between border-b border-slate-100 p-4 dark:border-slate-800">
        <span className="font-semibold">Menu</span>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-contain p-3 pb-6" aria-label="Main navigation">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            onClick={onClose}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm ${
                isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600'
              }`
            }
          >
            <Icon className="h-5 w-5" />
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
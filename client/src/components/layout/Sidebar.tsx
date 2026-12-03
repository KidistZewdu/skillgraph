import { ChevronLeft, ChevronRight, Sparkles } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { useApp } from '../../context/AppContext'
import { NAV_ITEMS } from './nav'

export function Sidebar() {
  const { state, setSidebarCollapsed } = useApp()
  const collapsed = state.sidebarCollapsed

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-slate-200/80 bg-white/90 backdrop-blur-md transition-premium lg:flex dark:border-slate-800 dark:bg-slate-950/90 ${
        collapsed ? 'w-[72px]' : 'w-64'
      }`}
    >
      <div className="flex h-16 items-center gap-2 border-b border-slate-100 px-4 dark:border-slate-800">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-accent-500 text-white shadow-lg shadow-brand-600/30">
          <Sparkles className="h-5 w-5" aria-hidden />
        </div>
        {!collapsed ? (
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">SkillGraph</p>
            <p className="text-[10px] uppercase tracking-wider text-slate-400">Career OS</p>
          </div>
        ) : null}
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-3" aria-label="Main">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            title={collapsed ? label : undefined}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-premium ${
                isActive
                  ? 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-200'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-slate-100'
              } ${collapsed ? 'justify-center' : ''}`
            }
          >
            <Icon className="h-5 w-5 shrink-0" aria-hidden />
            {!collapsed ? <span>{label}</span> : null}
          </NavLink>
        ))}
      </nav>

      <button
        type="button"
        onClick={() => setSidebarCollapsed(!collapsed)}
        className="m-3 flex items-center justify-center gap-2 rounded-xl border border-slate-200 py-2 text-xs text-slate-500 transition-premium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-900"
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        {!collapsed ? <span>Collapse</span> : null}
      </button>
    </aside>
  )
}
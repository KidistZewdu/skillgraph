import { Bell, LogOut, Menu, Moon, Sun } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useApp } from '../../context/AppContext'
import { careerById } from '../../data/careers'
import { Button } from '../ui/Button'

export function Header({ onMenuClick }: { onMenuClick?: () => void }) {
  const { state, setTheme, user, logout } = useApp()
  const career = state.targetCareer ? careerById.get(state.targetCareer) : null
  const isDark =
    state.theme === 'dark' ||
    (state.theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)

  const cycleTheme = () => {
    const order = ['light', 'dark', 'system'] as const
    const idx = order.indexOf(state.theme)
    setTheme(order[(idx + 1) % order.length])
  }

  return (
    <header className="sticky top-0 z-30 flex h-16 min-w-0 items-center justify-between gap-2 border-b border-slate-200/80 bg-white/80 px-3 backdrop-blur-md sm:px-4 dark:border-slate-800 dark:bg-slate-950/80 md:px-6">
      <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
        <button
          type="button"
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800"
          onClick={onMenuClick}
          aria-label="Open navigation"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <p className="text-xs text-slate-500 dark:text-slate-400">Welcome back</p>
          <p className="max-w-[8.5rem] truncate text-sm font-medium text-slate-900 sm:max-w-xs md:max-w-md dark:text-white">
            {state.profile.name}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1 sm:gap-2">
        {user ? (
          <span className="hidden max-w-[10rem] truncate text-xs text-slate-500 md:inline lg:max-w-xs">
            {user.email}
          </span>
        ) : (
          <Link to="/login">
            <Button variant="secondary" className="h-9 px-3 py-1 text-xs">
              Sign in
            </Button>
          </Link>
        )}
        {career ? (
          <span
            className="hidden max-w-[7.5rem] truncate rounded-lg bg-purple-100 px-2 py-1 text-xs font-medium text-purple-800 sm:inline lg:max-w-none lg:px-3 dark:bg-purple-500/20 dark:text-purple-200"
            title={`Target: ${career.label}`}
          >
            Target: {career.label}
          </span>
        ) : null}
        <button
          type="button"
          onClick={cycleTheme}
          className="rounded-xl p-2 text-slate-600 transition-premium hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          aria-label="Toggle theme"
        >
          {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
        </button>
        <button
          type="button"
          className="rounded-xl p-2 text-slate-400 transition-premium"
          aria-label="Notifications (planned)"
          title="Notifications — planned feature"
          disabled
        >
          <Bell className="h-5 w-5" />
        </button>
        {user ? (
          <button
            type="button"
            onClick={() => void logout()}
            className="rounded-xl p-2 text-slate-600 transition-premium hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut className="h-5 w-5" />
          </button>
        ) : null}
      </div>
    </header>
  )
}
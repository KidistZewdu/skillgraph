import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Sparkles, UserPlus } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { Button } from '../components/ui/Button'
import { Card, CardBody } from '../components/ui/Card'

export function Register() {
  const { register, authError, clearAuthError } = useApp()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [pending, setPending] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    clearAuthError()
    setPending(true)
    try {
      await register(email, password, displayName || undefined)
      navigate('/', { replace: true })
    } catch {
      // handled in context
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="flex min-h-screen min-w-0 items-center justify-center overflow-x-hidden bg-slate-50 p-4 dark:bg-slate-950">
      <Card className="w-full min-w-0 max-w-md">
        <CardBody className="space-y-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-accent-500 text-white">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-semibold">Create account</h1>
              <p className="text-sm text-slate-500">
                Guest and browser progress (profile, skills, tasks, certificates, project notes) moves into your new
                account workspace.
              </p>
            </div>
          </div>

          <form className="space-y-4" onSubmit={submit}>
            <label className="block text-sm">
              <span className="text-slate-500">Display name</span>
              <input
                type="text"
                autoComplete="name"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-900"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            </label>
            <label className="block text-sm">
              <span className="text-slate-500">Email</span>
              <input
                type="email"
                required
                autoComplete="email"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-900"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            <label className="block text-sm">
              <span className="text-slate-500">Password (min. 8 characters)</span>
              <input
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-900"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
            {authError ? (
              <p className="text-sm text-red-600 dark:text-red-400" role="alert">
                {authError}
              </p>
            ) : null}
            <Button type="submit" className="w-full" disabled={pending}>
              <UserPlus className="h-4 w-4" /> {pending ? 'Creating…' : 'Create account'}
            </Button>
          </form>

          <p className="text-center text-sm text-slate-500">
            Already have an account?{' '}
            <Link to="/login" className="font-medium text-brand-600 hover:underline dark:text-brand-300">
              Sign in
            </Link>
          </p>
        </CardBody>
      </Card>
    </div>
  )
}
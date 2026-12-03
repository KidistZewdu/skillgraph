import { AlertCircle, Download, RefreshCw, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { loadState } from '../lib/storage'
import {
  buildSkillgraphBackup,
  formatBackupConfirmMessage,
  parseBackupJsonText,
} from '../lib/stateBackup'
import { PageHeader } from '../components/ui/PageHeader'
import { SampleDataBanner } from '../components/ui/SampleDataBanner'
import { Card, CardBody, CardHeader } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import type { ThemeMode } from '../types'
import { syncStatusLabel } from '../lib/syncMessaging'

export function Settings() {
  const { state, setTheme, resetToSampleData, syncStatus, clientId, user, importBackupState } =
    useApp()
  const [importError, setImportError] = useState<string | null>(null)
  const [importDetail, setImportDetail] = useState<string[] | null>(null)
  const [importing, setImporting] = useState(false)

  const themes: { id: ThemeMode; label: string }[] = [
    { id: 'light', label: 'Light' },
    { id: 'dark', label: 'Dark' },
    { id: 'system', label: 'System' },
  ]

  const exportData = () => {
    const blob = new Blob([JSON.stringify(buildSkillgraphBackup(state), null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'skillgraph-export.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  const importData = () => {
    setImportError(null)
    setImportDetail(null)
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'application/json,.json'
    input.onchange = async () => {
      const file = input.files?.[0]
      if (!file) return
      const text = await file.text()
      const validated = parseBackupJsonText(text)
      if (!validated.ok) {
        setImportError(validated.error)
        setImportDetail('details' in validated ? (validated.details ?? null) : null)
        return
      }

      const confirmed = window.confirm(formatBackupConfirmMessage(validated.state))
      if (!confirmed) return

      setImporting(true)
      try {
        await importBackupState(validated.state)
        setImportError(null)
        setImportDetail(null)
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Import sync failed'
        setImportError(
          `${message}. Your previous profile, certificates, and project progress were kept.`,
        )
        setImportDetail(null)
      } finally {
        setImporting(false)
      }
    }
    input.click()
  }

  const clearData = async () => {
    if (window.confirm('Reset SkillGraph data in this browser and SQLite workspace?')) {
      try {
        await resetToSampleData()
        window.location.reload()
      } catch (err) {
        setImportError(err instanceof Error ? err.message : 'Could not reset the workspace.')
      }
    }
  }

  const syncLabel = syncStatusLabel(user, syncStatus)

  return (
    <>
      <PageHeader title="Settings" subtitle="Account, appearance, and SQLite-backed sync." />
      <SampleDataBanner />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Account" />
          <CardBody className="space-y-3">
            {user ? (
              <>
                <p className="text-sm font-medium text-slate-900 dark:text-white">{user.displayName}</p>
                <p className="text-sm text-slate-500">{user.email}</p>
                <Badge tone="success">Signed in</Badge>
              </>
            ) : (
              <>
                <p className="text-sm text-slate-500">
                  Guest mode uses an anonymous workspace. Create an account to keep data tied to you across browsers.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Link to="/register">
                    <Button>Create account</Button>
                  </Link>
                  <Link to="/login">
                    <Button variant="secondary">Sign in</Button>
                  </Link>
                </div>
              </>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Appearance" />
          <CardBody className="flex flex-wrap gap-2">
            {themes.map((t) => (
              <Button
                key={t.id}
                variant={state.theme === t.id ? 'primary' : 'secondary'}
                onClick={() => setTheme(t.id)}
              >
                {t.label}
              </Button>
            ))}
          </CardBody>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title="Sync & storage" description="Passwords use scrypt; sessions use HTTP-only cookies." />
          <CardBody className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-600 dark:text-slate-300">Status</span>
              <Badge tone={syncStatus === 'offline' ? 'warning' : 'success'}>{syncLabel}</Badge>
            </div>
            <p className="text-xs text-slate-500">
              {user ? `Account id: ${user.id}` : `Guest workspace id: ${clientId}`}
            </p>
            <p className="text-xs text-slate-500">
              Import validates backups (profile, tasks, personal certificates, and project progress) before replacing
              data. You will be asked to confirm; nothing changes if validation or sync fails.
            </p>

            {importError ? (
              <div
                className="flex gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-900 dark:border-red-500/40 dark:bg-red-500/10 dark:text-red-100"
                role="alert"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                <div>
                  <p>{importError}</p>
                  {importDetail?.length ? (
                    <ul className="mt-2 list-inside list-disc text-xs">
                      {importDetail.slice(0, 8).map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                      {importDetail.length > 8 ? (
                        <li>…and {importDetail.length - 8} more issue(s)</li>
                      ) : null}
                    </ul>
                  ) : null}
                </div>
              </div>
            ) : null}

            <Button variant="secondary" className="w-full min-w-0 justify-start whitespace-normal text-left" onClick={exportData}>
              <Download className="h-4 w-4" /> Export JSON
            </Button>
            <Button
              variant="secondary"
              className="w-full min-w-0 justify-start whitespace-normal text-left"
              onClick={importData}
              disabled={importing}
            >
              <RefreshCw className="h-4 w-4" /> Import JSON & sync
            </Button>
            <Button variant="danger" className="w-full min-w-0 justify-start whitespace-normal text-left" onClick={clearData}>
              <Trash2 className="h-4 w-4" /> Reset workspace
            </Button>
            <p className="text-xs text-slate-500">
              Browser cache (localStorage) · Profile on screen: {loadState().profile.name}
            </p>
          </CardBody>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title="Planned enhancements" />
          <CardBody>
            <ul className="list-disc space-y-2 pl-5 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <strong>AI</strong> résumé understanding (today: in-browser PDF/TXT extraction + rule-based skill
                suggestions)
              </li>
              <li>
                <strong>AI</strong> career recommendations and coaching alongside rule-based roadmaps
              </li>
              <li>In-app notifications and third-party certificate verification</li>
            </ul>
          </CardBody>
        </Card>
      </div>
    </>
  )
}

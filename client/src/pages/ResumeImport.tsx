import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertCircle, Check, FileUp, Info, Sparkles } from 'lucide-react'
import {
  extractTextFromResume,
  MAX_PDF_BYTES,
  MAX_TXT_BYTES,
  validateResumeFile,
} from '../lib/resumeImport'
import { suggestSkillsFromResumeText, type SkillSuggestion } from '../lib/skillMatcher'
import { useApp } from '../context/AppContext'
import { PageHeader } from '../components/ui/PageHeader'
import { Card, CardBody, CardHeader } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { EmptyState } from '../components/ui/EmptyState'

type Step = 'upload' | 'review' | 'done'

export function ResumeImport() {
  const { state, applyResumeSkills } = useApp()
  const [step, setStep] = useState<Step>('upload')
  const [fileName, setFileName] = useState<string | null>(null)
  const [extractedPreview, setExtractedPreview] = useState('')
  const [suggestions, setSuggestions] = useState<SkillSuggestion[]>([])
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [addedCount, setAddedCount] = useState(0)

  const alreadyHave = useMemo(() => new Set(state.userSkills), [state.userSkills])

  const onFile = async (file: File | null) => {
    setError(null)
    if (!file) return
    const validation = validateResumeFile(file)
    if (!validation.ok) {
      setError(validation.error)
      return
    }
    setBusy(true)
    try {
      const text = await extractTextFromResume(file)
      const found = suggestSkillsFromResumeText(text)
      setFileName(file.name)
      setExtractedPreview(text.slice(0, 1200))
      setSuggestions(found)
      const preselect = new Set(
        found.filter((s) => !alreadyHave.has(s.skillId)).map((s) => s.skillId),
      )
      setSelected(preselect)
      setStep(found.length > 0 ? 'review' : 'review')
      if (found.length === 0) {
        setError(
          'No catalog skills matched this résumé with rule-based rules. You can add skills manually in Skills Assessment.',
        )
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed')
      setStep('upload')
    } finally {
      setBusy(false)
    }
  }

  const toggle = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const confirm = () => {
    const ids = [...selected].filter((id) => !alreadyHave.has(id))
    if (ids.length === 0) {
      setError('No new skills selected — tick suggestions you want to add.')
      return
    }
    applyResumeSkills(ids)
    setAddedCount(ids.length)
    setError(null)
    setStep('done')
  }

  const reset = () => {
    setStep('upload')
    setFileName(null)
    setExtractedPreview('')
    setSuggestions([])
    setSelected(new Set())
    setError(null)
    setAddedCount(0)
  }

  return (
    <>
      <PageHeader
        title="Résumé import"
        subtitle="PDF or TXT — text is extracted in your browser. Skill suggestions are rule-based; AI résumé understanding is planned."
      />

      <div className="mb-6 flex gap-3 rounded-xl border border-purple-200 bg-purple-50 px-4 py-3 text-sm text-purple-900 dark:border-purple-500/30 dark:bg-purple-500/10 dark:text-purple-100">
        <Sparkles className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        <p>
          <strong>Rule-based suggestions</strong> — PDF/TXT text is matched against the SkillGraph catalog and aliases.
          No AI service is used. Selected skills save to your account or guest workspace when you confirm.
        </p>
      </div>

      {step === 'upload' ? (
        <Card>
          <CardHeader
            title="Choose a file"
            description={`PDF up to ${(MAX_PDF_BYTES / (1024 * 1024)).toFixed(0)} MB · TXT up to ${(MAX_TXT_BYTES / 1024).toFixed(0)} KB`}
          />
          <CardBody className="space-y-4">
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-12 transition-premium hover:border-brand-400 dark:border-slate-600 dark:bg-slate-900/40">
              <FileUp className="mb-3 h-10 w-10 text-brand-500" aria-hidden />
              <span className="text-sm font-medium">Click to upload PDF or .txt</span>
              <span className="mt-1 text-xs text-slate-500">Processed locally in your browser</span>
              <input
                type="file"
                accept=".pdf,.txt,application/pdf,text/plain"
                className="sr-only"
                disabled={busy}
                onChange={(e) => void onFile(e.target.files?.[0] ?? null)}
              />
            </label>
            {busy ? <p className="text-center text-sm text-slate-500">Extracting text…</p> : null}
            {error ? <ErrorBox message={error} /> : null}
          </CardBody>
        </Card>
      ) : null}

      {step === 'review' ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader title="Extracted text preview" description={fileName ?? ''} />
            <CardBody>
              <p className="max-h-64 overflow-y-auto overflow-x-hidden break-words whitespace-pre-wrap text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {extractedPreview}
                {extractedPreview.length >= 1200 ? '…' : ''}
              </p>
              <Button variant="ghost" className="mt-3" onClick={reset}>
                Upload a different file
              </Button>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Suggested skills"
              description="Toggle items to add. Skills you already have are marked."
            />
            <CardBody className="space-y-3">
              {suggestions.length === 0 ? (
                <EmptyState
                  icon={Info}
                  title="No matches"
                  description="Try another export format or add skills manually."
                  action={
                    <Link to="/skills">
                      <Button>Skills Assessment</Button>
                    </Link>
                  }
                />
              ) : (
                <ul className="max-h-96 space-y-2 overflow-y-auto">
                  {suggestions.map((s) => {
                    const owned = alreadyHave.has(s.skillId)
                    const on = selected.has(s.skillId)
                    return (
                      <li key={s.skillId}>
                        <button
                          type="button"
                          disabled={owned}
                          onClick={() => toggle(s.skillId)}
                          className={`flex w-full items-start justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-sm transition-premium ${
                            owned
                              ? 'border-slate-200 opacity-60 dark:border-slate-700'
                              : on
                                ? 'border-brand-500 bg-brand-50 dark:bg-brand-500/10'
                                : 'border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          <span>
                            <span className="font-medium">{s.name}</span>
                            <span className="ml-2 inline-flex">
                              <Badge tone="purple">Rule-based</Badge>
                            </span>
                            {owned ? (
                              <span className="ml-1 inline-flex">
                                <Badge tone="success">Already in profile</Badge>
                              </span>
                            ) : null}
                            <span className="mt-1 block text-xs text-slate-500">
                              Matched: {s.matchedTerms.join(', ')} · {s.rules.join(', ')}
                            </span>
                          </span>
                          {owned ? null : on ? (
                            <Check className="h-5 w-5 shrink-0 text-brand-600" />
                          ) : (
                            <span className="h-5 w-5 shrink-0 rounded border border-slate-300" />
                          )}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
              {error ? <ErrorBox message={error} /> : null}
              <div className="flex flex-wrap gap-2 pt-2">
                <Button onClick={confirm} disabled={suggestions.length === 0}>
                  Confirm selected skills
                </Button>
                <Button variant="secondary" onClick={() => setSelected(new Set())}>
                  Clear selection
                </Button>
              </div>
            </CardBody>
          </Card>
        </div>
      ) : null}

      {step === 'done' ? (
        <Card>
          <CardBody className="space-y-4 py-10 text-center">
            <Check className="mx-auto h-12 w-12 text-emerald-500" aria-hidden />
            <h2 className="text-xl font-semibold">Skills updated</h2>
            <p className="text-slate-500">
              Added {addedCount} skill{addedCount === 1 ? '' : 's'} to your profile. Gap analysis and roadmap
              recalculate automatically from your account data.
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <Link to="/gap-analysis">
                <Button variant="secondary">View gap analysis</Button>
              </Link>
              <Link to="/roadmap">
                <Button>Career roadmap</Button>
              </Link>
              <Button variant="ghost" onClick={reset}>
                Import another résumé
              </Button>
            </div>
          </CardBody>
        </Card>
      ) : null}
    </>
  )
}

function ErrorBox({ message }: { message: string }) {
  return (
    <div className="flex gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200">
      <AlertCircle className="h-4 w-4 shrink-0" aria-hidden />
      <span>{message}</span>
    </div>
  )
}
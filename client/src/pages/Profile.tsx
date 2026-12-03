import { useState } from 'react'
import { UserCircle } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { careerById } from '../data/careers'
import { getSkillsByIds } from '../data/skills'
import { Card, CardBody, CardHeader } from '../components/ui/Card'
import { PageHeader } from '../components/ui/PageHeader'
import { SampleDataBanner } from '../components/ui/SampleDataBanner'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import type { UserProfile } from '../types'
import { SAMPLE_PROFILE } from '../data/sampleProfile'
import { describeAccountSync } from '../lib/syncMessaging'

function isStarterPlaceholderProfile(profile: UserProfile): boolean {
  return profile.name === SAMPLE_PROFILE.name && profile.email === SAMPLE_PROFILE.email
}

export function Profile() {
  const { state, setProfile, gap, user, syncStatus } = useApp()
  const [draft, setDraft] = useState<UserProfile>(state.profile)
  const [editing, setEditing] = useState(false)
  const career = state.targetCareer ? careerById.get(state.targetCareer) : null
  const skills = getSkillsByIds(state.userSkills)

  const save = () => {
    setProfile(draft)
    setEditing(false)
  }

  return (
    <>
      <PageHeader
        title="My Profile"
        subtitle={
          <>
            <span className="block sm:inline">Your public-facing details.</span>{' '}
            <span className="mt-1 block text-xs sm:mt-0 sm:inline sm:text-sm">
              {describeAccountSync(user, syncStatus)}
            </span>
          </>
        }
        action={
          editing ? (
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => { setDraft(state.profile); setEditing(false) }}>
                Cancel
              </Button>
              <Button onClick={save}>Save profile</Button>
            </div>
          ) : (
            <Button variant="secondary" onClick={() => setEditing(true)}>
              Edit profile
            </Button>
          )
        }
      />
      {isStarterPlaceholderProfile(state.profile) ? (
        <SampleDataBanner
          message="Starter placeholder profile — edit and save to replace example values with your own."
          includeSyncHint
        />
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Personal information" />
          <CardBody className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" value={editing ? draft.name : state.profile.name} editing={editing} onChange={(v) => setDraft({ ...draft, name: v })} />
            <Field label="Email" value={editing ? draft.email : state.profile.email} editing={editing} onChange={(v) => setDraft({ ...draft, email: v })} />
            <Field label="Title" value={editing ? draft.title : state.profile.title} editing={editing} onChange={(v) => setDraft({ ...draft, title: v })} />
            <Field label="Location" value={editing ? draft.location : state.profile.location} editing={editing} onChange={(v) => setDraft({ ...draft, location: v })} />
            <Field label="Years experience" value={String(editing ? draft.yearsExperience : state.profile.yearsExperience)} editing={editing} onChange={(v) => setDraft({ ...draft, yearsExperience: Number(v) || 0 })} />
            <Field label="LinkedIn" value={editing ? draft.linkedin : state.profile.linkedin} editing={editing} onChange={(v) => setDraft({ ...draft, linkedin: v })} />
            <Field label="GitHub" value={editing ? draft.github : state.profile.github} editing={editing} onChange={(v) => setDraft({ ...draft, github: v })} className="sm:col-span-2" />
            <div className="sm:col-span-2">
              <label className="text-xs font-medium text-slate-500">Bio</label>
              {editing ? (
                <textarea
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white p-3 text-sm dark:border-slate-700 dark:bg-slate-900"
                  rows={4}
                  value={draft.bio}
                  onChange={(e) => setDraft({ ...draft, bio: e.target.value })}
                />
              ) : (
                <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">{state.profile.bio}</p>
              )}
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Career focus" />
          <CardBody className="space-y-4">
            <div className="flex items-center gap-3">
              <p>
                <UserCircle className="h-12 w-12 text-brand-500" />
              </p>
              <div>
                <p className="font-medium">{state.profile.name}</p>
                <p className="text-xs text-slate-500">{state.profile.title}</p>
              </div>
            </div>
            {career ? (
              <>
                <Badge tone="purple">{career.label}</Badge>
                <p className="text-sm text-slate-500">
                  Checklist coverage: <strong>{gap?.coveragePercent ?? 0}%</strong>
                </p>
              </>
            ) : (
              <p className="text-sm text-slate-500">No target career selected.</p>
            )}
          </CardBody>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader title="Highlighted skills" description={`${skills.length} skills in your assessment`} />
          <CardBody className="flex flex-wrap gap-2">
            {skills.map((s) => (
              <Badge key={s.id} tone="brand">
                {s.name}
              </Badge>
            ))}
          </CardBody>
        </Card>
      </div>
    </>
  )
}

function Field({
  label,
  value,
  editing,
  onChange,
  className = '',
}: {
  label: string
  value: string
  editing: boolean
  onChange: (v: string) => void
  className?: string
}) {
  return (
    <div className={className}>
      <label className="text-xs font-medium text-slate-500">{label}</label>
      {editing ? (
        <input
          className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <p className="mt-1 text-sm text-slate-800 dark:text-slate-200">{value}</p>
      )}
    </div>
  )
}
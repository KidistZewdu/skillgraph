import { ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import type { PersonalCertificate } from '../../types'
import { useApp } from '../../context/AppContext'
import { Button } from '../ui/Button'
import { Card, CardBody } from '../ui/Card'

const emptyForm = {
  name: '',
  issuer: '',
  issuedAt: '',
  credentialUrl: '',
}

export function PersonalCertificatesPanel() {
  const {
    state,
    addPersonalCertificate,
    updatePersonalCertificate,
    deletePersonalCertificate,
  } = useApp()
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [showForm, setShowForm] = useState(false)

  const startAdd = () => {
    setEditingId(null)
    setForm(emptyForm)
    setShowForm(true)
  }

  const startEdit = (cert: PersonalCertificate) => {
    setEditingId(cert.id)
    setForm({
      name: cert.name,
      issuer: cert.issuer,
      issuedAt: cert.issuedAt,
      credentialUrl: cert.credentialUrl,
    })
    setShowForm(true)
  }

  const cancelForm = () => {
    setShowForm(false)
    setEditingId(null)
    setForm(emptyForm)
  }

  const submit = () => {
    const name = form.name.trim()
    const issuer = form.issuer.trim()
    if (!name || !issuer || !form.issuedAt) return
    const payload = {
      name,
      issuer,
      issuedAt: form.issuedAt,
      credentialUrl: form.credentialUrl.trim(),
    }
    if (editingId) {
      updatePersonalCertificate(editingId, payload)
    } else {
      addPersonalCertificate(payload)
    }
    cancelForm()
  }

  const certs = [...(state.personalCertificates ?? [])].sort((a, b) =>
    b.issuedAt.localeCompare(a.issuedAt),
  )

  return (
    <section className="mb-10 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            Your certificates
          </h2>
          <p className="text-sm text-slate-500">
            Real credentials you hold — saved to your account or guest workspace.
          </p>
        </div>
        {!showForm && (
          <Button variant="secondary" className="w-full shrink-0 sm:w-auto" onClick={startAdd}>
            <Plus className="h-4 w-4" aria-hidden />
            Add certificate
          </Button>
        )}
      </div>

      {showForm && (
        <Card>
          <CardBody className="space-y-3">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
              {editingId ? 'Edit certificate' : 'New certificate'}
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Name" required>
                <input
                  className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm dark:border-slate-600 dark:bg-slate-900"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. AWS Solutions Architect"
                />
              </Field>
              <Field label="Issuer" required>
                <input
                  className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm dark:border-slate-600 dark:bg-slate-900"
                  value={form.issuer}
                  onChange={(e) => setForm((f) => ({ ...f, issuer: e.target.value }))}
                  placeholder="e.g. Amazon Web Services"
                />
              </Field>
              <Field label="Issue date" required>
                <input
                  type="date"
                  className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm dark:border-slate-600 dark:bg-slate-900"
                  value={form.issuedAt}
                  onChange={(e) => setForm((f) => ({ ...f, issuedAt: e.target.value }))}
                />
              </Field>
              <Field label="Credential link (optional)">
                <input
                  type="url"
                  className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm dark:border-slate-600 dark:bg-slate-900"
                  value={form.credentialUrl}
                  onChange={(e) => setForm((f) => ({ ...f, credentialUrl: e.target.value }))}
                  placeholder="https://…"
                />
              </Field>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button onClick={submit} disabled={!form.name.trim() || !form.issuer.trim() || !form.issuedAt}>
                {editingId ? 'Save changes' : 'Add certificate'}
              </Button>
              <Button variant="ghost" onClick={cancelForm}>
                Cancel
              </Button>
            </div>
          </CardBody>
        </Card>
      )}

      {certs.length === 0 && !showForm ? (
        <p className="rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center text-sm text-slate-500 dark:border-slate-700">
          No personal certificates yet. Add one to track issuers, dates, and verification links.
        </p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {certs.map((cert) => (
            <li key={cert.id}>
              <Card>
                <CardBody className="space-y-2">
                  <h3 className="text-base font-semibold">{cert.name}</h3>
                  <p className="text-sm text-slate-500">
                    {cert.issuer} · Issued {formatDate(cert.issuedAt)}
                  </p>
                  {cert.credentialUrl ? (
                    <a
                      href={cert.credentialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-sm text-brand-600 hover:underline dark:text-brand-400"
                    >
                      View credential
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                    </a>
                  ) : null}
                  <div className="flex gap-2 pt-2">
                    <Button variant="ghost" onClick={() => startEdit(cert)}>
                      <Pencil className="h-4 w-4" aria-hidden />
                      Edit
                    </Button>
                    <Button variant="ghost" onClick={() => deletePersonalCertificate(cert.id)}>
                      <Trash2 className="h-4 w-4 text-red-600" aria-hidden />
                      Delete
                    </Button>
                  </div>
                </CardBody>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function Field({
  label,
  required,
  children,
}: {
  label: string
  required?: boolean
  children: React.ReactNode
}) {
  return (
    <label className="block text-xs text-slate-500">
      {label}
      {required ? <span className="text-red-500"> *</span> : null}
      <div className="mt-1">{children}</div>
    </label>
  )
}

function formatDate(iso: string) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    return iso
  }
  try {
    return new Date(iso).toLocaleDateString()
  } catch {
    return iso
  }
}
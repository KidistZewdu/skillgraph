import { Award } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { SAMPLE_CERTIFICATES } from '../data/certificates'
import { PersonalCertificatesPanel } from '../components/certificates/PersonalCertificatesPanel'
import { PageHeader } from '../components/ui/PageHeader'
import { SampleDataBanner } from '../components/ui/SampleDataBanner'
import { Card, CardBody } from '../components/ui/Card'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'

export function Certificates() {
  const { state, toggleCertificateEarned } = useApp()

  const visible = state.targetCareer
    ? SAMPLE_CERTIFICATES.filter((c) => c.careerIds.includes(state.targetCareer!))
    : SAMPLE_CERTIFICATES

  return (
    <>
      <PageHeader
        title="Certificates"
        subtitle="Track your real credentials and explore example certificates for your target career."
      />

      <PersonalCertificatesPanel />

      <section className="space-y-4">
        <SampleDataBanner message="The section below uses example certificates only — they are not verified and do not replace your personal entries above." />
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            Example certificates
          </h2>
          <p className="text-sm text-slate-500">
            Illustrative placeholders for roadmap planning. Toggle earned status for practice only.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {visible.map((cert) => {
            const earned = state.earnedCertificateIds.includes(cert.id)
            return (
              <Card key={cert.id} className={earned ? 'ring-2 ring-brand-500/40' : ''}>
                <CardBody className="space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <Award className="h-8 w-8 text-brand-500" aria-hidden />
                    <div className="flex flex-wrap gap-2">
                      <Badge tone="neutral">Example</Badge>
                      {earned ? (
                        <Badge tone="success">Marked earned</Badge>
                      ) : (
                        <Badge tone="neutral">Not marked</Badge>
                      )}
                    </div>
                  </div>
                  <h3 className="text-lg font-semibold">{cert.name}</h3>
                  <p className="text-sm text-slate-500">
                    {cert.issuer} · Issued {cert.issuedAt}
                  </p>
                  <p className="text-xs text-slate-400">Sample ID: {cert.credentialId}</p>
                  <Button variant={earned ? 'ghost' : 'secondary'} onClick={() => toggleCertificateEarned(cert.id)}>
                    {earned ? 'Unmark example' : 'Mark as earned (practice)'}
                  </Button>
                </CardBody>
              </Card>
            )
          })}
        </div>
      </section>
    </>
  )
}
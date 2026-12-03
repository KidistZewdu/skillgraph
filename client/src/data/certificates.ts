import type { Certificate } from '../types'

/** Example certificates — clearly labelled in UI; not verified credentials */
export const SAMPLE_CERTIFICATES: Certificate[] = [
  {
    id: 'cert-1',
    name: 'AWS Cloud Practitioner',
    issuer: 'Amazon Web Services',
    issuedAt: '2025-06-12',
    credentialId: 'AWS-CP-EXAMPLE-001',
    careerIds: ['cloud-engineer', 'devops-engineer'],
  },
  {
    id: 'cert-2',
    name: 'Meta Front-End Developer Professional',
    issuer: 'Meta / Coursera',
    issuedAt: '2025-03-20',
    credentialId: 'META-FE-EXAMPLE',
    careerIds: ['frontend-developer', 'full-stack-developer'],
  },
  {
    id: 'cert-3',
    name: 'Google Cybersecurity Certificate',
    issuer: 'Google / Coursera',
    issuedAt: '2024-11-08',
    credentialId: 'GOOG-SEC-EXAMPLE',
    careerIds: ['cybersecurity-analyst'],
  },
]
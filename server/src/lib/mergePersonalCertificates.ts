import type { PersonalCertificate } from '../types/state.js'

export function mergePersonalCertificates(
  server: PersonalCertificate[],
  local: PersonalCertificate[],
): PersonalCertificate[] {
  const byId = new Map<string, PersonalCertificate>()
  for (const cert of server ?? []) {
    byId.set(cert.id, cert)
  }
  for (const cert of local ?? []) {
    const existing = byId.get(cert.id)
    if (!existing) {
      byId.set(cert.id, cert)
      continue
    }
    const existingTs = Date.parse(existing.updatedAt)
    const incomingTs = Date.parse(cert.updatedAt)
    byId.set(cert.id, incomingTs >= existingTs ? cert : existing)
  }
  return [...byId.values()].sort((a, b) => b.issuedAt.localeCompare(a.issuedAt))
}
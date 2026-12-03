import type { ProjectTrackEntry } from '../types/state.js'

export function mergeProjectTracking(
  server: Record<string, ProjectTrackEntry>,
  local: Record<string, ProjectTrackEntry>,
): Record<string, ProjectTrackEntry> {
  const out: Record<string, ProjectTrackEntry> = { ...server }
  for (const [projectId, entry] of Object.entries(local ?? {})) {
    const existing = out[projectId]
    if (!existing) {
      out[projectId] = entry
      continue
    }
    const existingTs = Date.parse(existing.updatedAt)
    const incomingTs = Date.parse(entry.updatedAt)
    out[projectId] = incomingTs >= existingTs ? entry : existing
  }
  return out
}
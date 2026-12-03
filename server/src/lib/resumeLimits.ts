export const MAX_PDF_BYTES = 2 * 1024 * 1024
export const MAX_TXT_BYTES = 512 * 1024

export function validateResumeFileMeta(input: {
  fileName: string
  mimeType: string
  sizeBytes: number
}):
  | { ok: true; kind: 'pdf' | 'txt' }
  | { ok: false; error: string } {
  const name = input.fileName.toLowerCase()
  const isPdf = input.mimeType === 'application/pdf' || name.endsWith('.pdf')
  const isTxt =
    input.mimeType === 'text/plain' || name.endsWith('.txt') || input.mimeType === ''

  if (!isPdf && !isTxt) {
    return { ok: false, error: 'Only PDF or plain-text (.txt) résumés are supported.' }
  }

  if (input.sizeBytes === 0) {
    return { ok: false, error: 'The selected file is empty.' }
  }

  if (isPdf && input.sizeBytes > MAX_PDF_BYTES) {
    return { ok: false, error: `PDF exceeds ${MAX_PDF_BYTES} byte limit.` }
  }

  if (isTxt && input.sizeBytes > MAX_TXT_BYTES) {
    return { ok: false, error: `TXT exceeds ${MAX_TXT_BYTES} byte limit.` }
  }

  return { ok: true, kind: isPdf ? 'pdf' : 'txt' }
}
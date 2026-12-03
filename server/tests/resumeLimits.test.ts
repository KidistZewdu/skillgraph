import { describe, expect, it } from 'vitest'
import { MAX_PDF_BYTES, MAX_TXT_BYTES, validateResumeFileMeta } from '../src/lib/resumeLimits.js'

describe('validateResumeFileMeta', () => {
  it('rejects unsupported types', () => {
    const result = validateResumeFileMeta({
      fileName: 'resume.docx',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      sizeBytes: 1000,
    })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toMatch(/PDF or plain-text/)
  })

  it('enforces PDF size cap', () => {
    const result = validateResumeFileMeta({
      fileName: 'resume.pdf',
      mimeType: 'application/pdf',
      sizeBytes: MAX_PDF_BYTES + 1,
    })
    expect(result.ok).toBe(false)
  })

  it('accepts valid TXT', () => {
    const result = validateResumeFileMeta({
      fileName: 'resume.txt',
      mimeType: 'text/plain',
      sizeBytes: MAX_TXT_BYTES - 1,
    })
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.kind).toBe('txt')
  })
})
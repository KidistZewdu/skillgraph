import { GlobalWorkerOptions, getDocument } from 'pdfjs-dist'
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

GlobalWorkerOptions.workerSrc = pdfWorker

export const MAX_PDF_BYTES = 2 * 1024 * 1024
export const MAX_TXT_BYTES = 512 * 1024
export const MIN_TEXT_CHARS = 40

export type ResumeValidationResult =
  | { ok: true; kind: 'pdf' | 'txt' }
  | { ok: false; error: string }

export function validateResumeFile(file: File): ResumeValidationResult {
  const name = file.name.toLowerCase()
  const isPdf = file.type === 'application/pdf' || name.endsWith('.pdf')
  const isTxt =
    file.type === 'text/plain' || name.endsWith('.txt') || file.type === ''

  if (!isPdf && !isTxt) {
    return {
      ok: false,
      error: 'Only PDF or plain-text (.txt) résumés are supported.',
    }
  }

  if (isPdf && file.size > MAX_PDF_BYTES) {
    return {
      ok: false,
      error: `PDF is too large (${formatBytes(file.size)}). Maximum size is ${formatBytes(MAX_PDF_BYTES)}.`,
    }
  }

  if (isTxt && file.size > MAX_TXT_BYTES) {
    return {
      ok: false,
      error: `Text file is too large (${formatBytes(file.size)}). Maximum size is ${formatBytes(MAX_TXT_BYTES)}.`,
    }
  }

  if (file.size === 0) {
    return { ok: false, error: 'The selected file is empty.' }
  }

  return { ok: true, kind: isPdf ? 'pdf' : 'txt' }
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

async function readTxt(file: File): Promise<string> {
  const text = await file.text()
  return text.replace(/\u0000/g, ' ').trim()
}

async function readPdf(file: File): Promise<string> {
  const data = new Uint8Array(await file.arrayBuffer())
  const loadingTask = getDocument({ data, useSystemFonts: true })
  const pdf = await loadingTask.promise
  const parts: string[] = []
  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum += 1) {
    const page = await pdf.getPage(pageNum)
    const content = await page.getTextContent()
    const line = content.items
      .map((item) => ('str' in item ? item.str : ''))
      .join(' ')
    parts.push(line)
  }
  return parts.join('\n').replace(/\s+/g, ' ').trim()
}

export async function extractTextFromResume(file: File): Promise<string> {
  const validation = validateResumeFile(file)
  if (!validation.ok) {
    throw new Error(validation.error)
  }

  try {
    const text =
      validation.kind === 'pdf' ? await readPdf(file) : await readTxt(file)
    if (text.length < MIN_TEXT_CHARS) {
      throw new Error(
        `Could not extract enough text (${text.length} characters). Try a text-based PDF or upload a .txt export.`,
      )
    }
    return text
  } catch (err) {
    if (err instanceof Error && err.message.includes('enough text')) throw err
    if (validation.kind === 'pdf') {
      throw new Error(
        'Failed to read this PDF. It may be scanned/image-only — export a text PDF or use a .txt file.',
      )
    }
    throw new Error('Failed to read the text file. Please try again.')
  }
}
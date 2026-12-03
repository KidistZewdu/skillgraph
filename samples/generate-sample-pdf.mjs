// Create a text-based PDF fixture using Node.js only; no resume data leaves this folder.
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const text = readFileSync(new URL('./sample-resume.txt', import.meta.url), 'utf8')
if (/[^\x20-\x7e\r\n]/.test(text)) {
  throw new Error('This sample PDF generator supports ASCII text only.')
}

const lines = text.trimEnd().split(/\r?\n/).flatMap((line) => {
  const wrapped = []
  let row = ''
  for (const word of line.split(/\s+/)) {
    if (row && row.length + word.length + 1 > 85) {
      wrapped.push(row)
      row = ''
    }
    row += `${row ? ' ' : ''}${word}`
  }
  return [...wrapped, row]
})
if (lines.length > 46) throw new Error('Sample text exceeds this one-page fixture.')

const escapePdf = (line) => line.replace(/[\\()]/g, '\\$&')
const content = [
  'BT', '/F1 11 Tf', '15 TL', '50 750 Td',
  ...lines.flatMap((line, index) => [
    ...(index ? ['T*'] : []),
    `(${escapePdf(line)}) Tj`,
  ]),
  'ET', '',
].join('\n')

const objects = [
  '<< /Type /Catalog /Pages 2 0 R >>',
  '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
  '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  `<< /Length ${Buffer.byteLength(content, 'ascii')} >>\nstream\n${content}endstream`,
]
let pdf = '%PDF-1.4\n'
const offsets = [0]
for (const [index, object] of objects.entries()) {
  offsets.push(Buffer.byteLength(pdf, 'ascii'))
  pdf += `${index + 1} 0 obj\n${object}\nendobj\n`
}
const xrefOffset = Buffer.byteLength(pdf, 'ascii')
pdf += `xref\n0 ${offsets.length}\n0000000000 65535 f \n`
pdf += offsets.slice(1).map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`).join('')
pdf += `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`

const output = new URL('./sample-resume.pdf', import.meta.url)
writeFileSync(output, pdf, 'ascii')
console.log(`Created ${fileURLToPath(output)} (${Buffer.byteLength(pdf, 'ascii')} bytes)`)

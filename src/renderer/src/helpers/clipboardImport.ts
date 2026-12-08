import { SECTION_KEYWORDS } from '../constants/sections'
import { t } from '../i18n'
import { normWords } from './text'

// Plain pasted text → slides (pure; the dialog previews this and imports it as a song).
export type SplitMode = 'lines' | 'paragraphs' | 'delimiter'

export interface SplitOptions {
  mode: SplitMode
  count: number // lines or paragraphs per slide (ignored for 'delimiter')
  delimiter: string
  detectLabels: boolean
}

export interface ImportSlide {
  label?: string
  content: string
}

export const DEFAULT_SPLIT: SplitOptions = { mode: 'lines', count: 2, delimiter: '//', detectLabels: true }

// "Câu 1" is a section name in hymnals but not a keyword in SECTION_KEYWORDS (it defaults to verse).
const LABEL_WORDS = [...SECTION_KEYWORDS.map(([kw]) => kw), 'cau']
const BARE_LABEL = new RegExp(`^(?:${LABEL_WORDS.join('|')})(?: ?\\d+[a-z]?)?$`)

// "[ĐK]", "Verse 1", "Điệp khúc:", "Câu 2" → the label text; anything else → undefined.
export function sectionLabelOf(line: string): string | undefined {
  const s = line.trim().replace(/\s*:$/, '')
  const bracket = s.match(/^\[([^\]]+)\]$/)
  if (bracket) return bracket[1].trim()
  return s && BARE_LABEL.test(normWords(s)) ? s : undefined
}

const clean = (text: string) => text.normalize('NFC').replace(/\r\n?/g, '\n')

// Runs of non-blank lines (lines are already trimmed).
const paragraphs = (lines: string[]): string[][] => {
  const out: string[][] = []
  let cur: string[] = []
  for (const l of lines) {
    if (l) cur.push(l)
    else if (cur.length) {
      out.push(cur)
      cur = []
    }
  }
  if (cur.length) out.push(cur)
  return out
}

export function splitClipboardText(text: string, opts: SplitOptions): ImportSlide[] {
  const n = Math.max(1, Math.floor(opts.count) || 1)
  const delim = opts.mode === 'delimiter' ? opts.delimiter : ''
  // Hard breaks (labels, delimiters) cut the text into chunks; a chunk carries the label in force.
  const chunks: { label?: string; lines: string[] }[] = [{ lines: [] }]
  const cut = (label?: string) => chunks.push({ label: label ?? chunks[chunks.length - 1].label, lines: [] })
  for (const raw of clean(text).split('\n')) {
    const line = raw.trim()
    const label = opts.detectLabels ? sectionLabelOf(line) : undefined
    if (label) cut(label)
    else if (delim && line.includes(delim)) {
      line.split(delim).forEach((piece, i) => {
        if (i) cut()
        chunks[chunks.length - 1].lines.push(piece.trim())
      })
    } else chunks[chunks.length - 1].lines.push(line)
  }

  const slides: ImportSlide[] = []
  for (const { label, lines } of chunks) {
    const add = (content: string) => content && slides.push({ label, content })
    const ps = paragraphs(lines)
    if (opts.mode === 'delimiter') add(ps.map((p) => p.join('\n')).join('\n\n'))
    else if (opts.mode === 'paragraphs') {
      for (let i = 0; i < ps.length; i += n) add(ps.slice(i, i + n).map((p) => p.join('\n')).join('\n\n'))
    } else for (const p of ps) for (let i = 0; i < p.length; i += n) add(p.slice(i, i + n).join('\n'))
  }
  return slides
}

// First line that is not a section label, trimmed.
export function defaultTitle(text: string): string {
  const line = clean(text).split('\n').map((l) => l.trim()).find((l) => l && !sectionLabelOf(l))
  return (line ?? '').slice(0, 80)
}

// Song markdown with exactly one section per slide. Unlabeled slides get "Câu N" (a section needs a header).
// Lyric lines that look like markdown syntax get an invisible leading character so they stay lyrics.
export function slidesToSongMarkdown(title: string, slides: ImportSlide[]): string {
  let n = 0
  const safe = (l: string) => (/^(#|\[|-{3,}\s*$)/.test(l.trim()) ? `​${l}` : l)
  const parts = slides.map((s) => `[${s.label ?? `Câu ${++n}`}]\n${s.content.split('\n').map(safe).join('\n')}`)
  return `# ${title.trim() || t('Bài hát mới')}\n\n${parts.join('\n\n')}\n`
}

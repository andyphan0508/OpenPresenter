import type { Slide } from '../types'
import type { GroupItem } from './slideFactory'
import { sectionTypeOf } from './songMarkdown'

/**
 * Reflow: a whole service item as plain text (same markers as song markdown).
 *   [ĐK]          ← optional label line at the top of a slide
 *   lyrics…
 *   ---           ← optional: translation below
 *   translation…
 *                 ← blank line = next slide
 */

export interface ReflowBlock {
  label?: string
  content: string
  translation?: string
}

const LABEL = /^\[([^\]]+)\]$/
// Stored text may carry stray blank lines at the ends (old imports); they would read as slide breaks.
const text = (s: Slide) => (s.textBlocks[0]?.content ?? '').trim()

export function slidesToReflow(slides: Slide[]): string {
  return slides
    .map((s) => {
      const lines = [s.label ? `[${s.label}]` : '', text(s), s.translation ? `---\n${s.translation.trim()}` : '']
      return lines.filter(Boolean).join('\n')
    })
    .join('\n\n')
}

export function parseReflow(text: string): ReflowBlock[] {
  return text
    .normalize('NFC')
    .replace(/\r\n?/g, '\n')
    .split(/\n(?:[ \t]*\n)+/) // one or more blank lines
    .map((block) => block.replace(/^\s*\n|\s+$/g, '').split('\n'))
    .map((lines) => {
      const m = lines[0]?.trim().match(LABEL)
      const body = m ? lines.slice(1) : lines
      const cut = body.findIndex((l) => /^-{3,}$/.test(l.trim()))
      const content = (cut < 0 ? body : body.slice(0, cut)).join('\n').trim()
      const translation = cut < 0 ? '' : body.slice(cut + 1).join('\n').trim()
      return { label: m?.[1].trim() || undefined, content, translation: translation || undefined }
    })
    .filter((b) => b.content || b.translation)
}

const same = (s: Slide, b: ReflowBlock) =>
  (s.label ?? undefined) === b.label && text(s) === b.content && (s.translation?.trim() || undefined) === b.translation

// Longest common run of unchanged slides, so their ids (live slide, program-sync signatures) survive the edit.
function lcs(old: Slide[], next: ReflowBlock[]): [number, number][] {
  const n = old.length
  const m = next.length
  const len = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0))
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--) len[i][j] = same(old[i], next[j]) ? len[i + 1][j + 1] + 1 : Math.max(len[i + 1][j], len[i][j + 1])
  const pairs: [number, number][] = []
  for (let i = 0, j = 0; i < n && j < m; ) {
    if (same(old[i], next[j])) pairs.push([i++, j++])
    else if (len[i + 1][j] >= len[i][j + 1]) i++
    else j++
  }
  return pairs
}

const edit = (s: Slide, b: ReflowBlock): Slide => ({
  ...s,
  label: b.label,
  // A changed label recolors the slide ("ĐK" → chorus); an unchanged one keeps its color (e.g. scripture).
  sectionType: b.label === s.label ? s.sectionType : b.label ? sectionTypeOf(b.label) : undefined,
  translation: b.translation,
  textBlocks: s.textBlocks.length
    ? s.textBlocks.map((tb, i) => (i === 0 ? { ...tb, content: b.content } : tb))
    : s.textBlocks
})

/**
 * New slide list for the item. Unchanged slides keep everything; between them, edited blocks reuse the
 * remaining old slides in order (keeping notes / background / id), extra blocks become new slides via `make`.
 */
export function reflowSlides(old: Slide[], text: string, make: (item: GroupItem) => Slide): Slide[] {
  const blocks = parseReflow(text)
  const anchors = [...lcs(old, blocks), [old.length, blocks.length] as [number, number]]
  const out: Slide[] = []
  let oi = 0
  let bi = 0
  for (const [ai, aj] of anchors) {
    const spare = old.slice(oi, ai)
    for (const b of blocks.slice(bi, aj)) {
      const reuse = spare.shift()
      out.push(reuse ? edit(reuse, b) : make({ label: b.label, content: b.content, translation: b.translation }))
    }
    if (ai < old.length) out.push(old[ai])
    oi = ai + 1
    bi = aj + 1
  }
  return out
}

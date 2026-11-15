import { sectionTypeOf } from './songMarkdown'
import { splitSlides } from './image'
import type { GroupItem } from './slideFactory'

export const CHORUS_LABEL = 'Điệp khúc'

// Editable preview: one block per slide, blank line between (blank lines inside a slide collapse).
export const slidesToText = (slides: { text: string }[]) =>
  slides.map((s) => s.text.replace(/\n\s*\n/g, '\n').trim()).filter(Boolean).join('\n\n')

const CHORUS = /^\[?\s*(?:đk|điệp khúc|chorus)(?![\p{L}\d])\s*\]?\s*[:.]?\s*(.*)$/iu
const VERSE = /^(?:câu\s*(\d+)\s*[.):]?|(\d+)\s*[.)])\s*(.*)$/iu

// "ĐK:" / "Chorus" → label Điệp khúc; "1." / "Câu 1" / "1)" → label Câu 1. The label line (or prefix) is stripped.
function labelBlock(block: string): GroupItem {
  const [first, ...rest] = block.split('\n')
  const join = (head: string) => [head, ...rest].filter((l, i) => i > 0 || l.trim()).join('\n')
  const c = first.trim().match(CHORUS)
  if (c) return { label: CHORUS_LABEL, sectionType: 'chorus', content: join(c[1]) }
  const v = first.trim().match(VERSE)
  if (v) {
    const label = `Câu ${v[1] ?? v[2]}`
    return { label, sectionType: sectionTypeOf(label), content: join(v[3]) }
  }
  return { content: block }
}

export const textToItems = (text: string): GroupItem[] =>
  splitSlides(text).map(labelBlock).filter((i) => i.content.trim())

// Song markdown for importSongMarkdown; unlabeled blocks continue the verse numbering.
export function itemsToSongMarkdown(title: string, items: GroupItem[]): string {
  let verse = 0
  const parts = items.map((i) => {
    const m = i.label?.match(/^Câu (\d+)$/)
    if (m) verse = Number(m[1])
    else if (!i.label) verse++
    return `[${i.label ?? `Câu ${verse}`}]\n${i.content}`
  })
  return `# ${title}\n\n${parts.join('\n\n')}\n`
}

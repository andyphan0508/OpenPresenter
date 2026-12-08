import { t } from '../i18n'
import type { Presentation, Song } from '../types'
import { songFieldsFromMarkdown } from './songFactory'

export interface FindOptions {
  ignoreAccents: boolean // "Chua" finds "Chúa", "dang" finds "đáng"
  matchCase: boolean
  wholeWord: boolean
}

export type FindScope = 'service' | 'services' | 'songs'

export type FindTarget =
  | { kind: 'slide'; presId: string; slideId: string; field: 'content' | 'translation'; blockId?: string }
  | { kind: 'song'; songId: string }

export interface FindHit {
  key: string
  target: FindTarget
  where: string // "Chúa Nhật 19/9 · slide 3" / "Bài hát: Ân Điển"
  text: string // the whole field, NFC
  start: number
  end: number
}

// One char at a time so every folded char maps back to its source index (Vietnamese letters fold 1 → 1).
function fold(c: string, o: FindOptions): string {
  let f = c
  if (o.ignoreAccents) f = f.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
  return o.matchCase ? f : f.toLowerCase()
}

const isWordChar = (c: string | undefined) => !!c && /[\p{L}\p{N}]/u.test(c)

// [start, end) ranges of `query` in `text` (both NFC).
export function findRanges(text: string, query: string, o: FindOptions): [number, number][] {
  if (!query) return []
  let folded = ''
  const map: number[] = []
  for (let i = 0; i < text.length; i++) {
    const f = fold(text[i], o)
    folded += f
    for (let k = 0; k < f.length; k++) map.push(i)
  }
  const q = [...query.normalize('NFC')].map((c) => fold(c, o)).join('')
  if (!q) return []
  const out: [number, number][] = []
  for (let at = folded.indexOf(q); at >= 0; at = folded.indexOf(q, at + q.length)) {
    const start = map[at]
    const end = map[at + q.length - 1] + 1
    if (o.wholeWord && (isWordChar(text[start - 1]) || isWordChar(text[end]))) continue
    out.push([start, end])
  }
  return out
}

// Replace the given ranges (any order), right to left so earlier indexes stay valid.
export function replaceRanges(text: string, ranges: [number, number][], replacement: string): string {
  return [...ranges].sort((a, b) => b[0] - a[0]).reduce((t, [s, e]) => t.slice(0, s) + replacement + t.slice(e), text)
}

function hitsIn(text: string, query: string, o: FindOptions, target: FindTarget, where: string, keyBase: string): FindHit[] {
  const nfc = text.normalize('NFC')
  return findRanges(nfc, query, o).map(([start, end]) => ({ key: `${keyBase}:${start}`, target, where, text: nfc, start, end }))
}

// Every match in the chosen scope. Service slides are copies of songs, so the scopes never overlap.
export function findAll(
  scope: FindScope,
  query: string,
  o: FindOptions,
  data: { presentations: Presentation[]; songs: Song[]; currentPresentationId: string | null }
): FindHit[] {
  if (scope === 'songs') {
    return data.songs.flatMap((song) =>
      hitsIn(song.rawMarkdown, query, o, { kind: 'song', songId: song.id }, t('Bài hát: {title}', { title: song.title }), `song:${song.id}`).filter((h) =>
        onLyricLine(h.text, h.start)
      )
    )
  }
  const pres = scope === 'service' ? data.presentations.filter((p) => p.id === data.currentPresentationId) : data.presentations
  return pres.flatMap((p) =>
    p.slides.flatMap((slide, i) => {
      const where = `${scope === 'services' ? `${p.name} · ` : ''}slide ${i + 1}${slide.group ? ` (${slide.group.title})` : ''}`
      const base = { kind: 'slide' as const, presId: p.id, slideId: slide.id }
      return [
        ...slide.textBlocks.flatMap((b) =>
          hitsIn(b.content, query, o, { ...base, field: 'content', blockId: b.id }, where, `${slide.id}:${b.id}`)
        ),
        ...(slide.translation ? hitsIn(slide.translation, query, o, { ...base, field: 'translation' }, where, `${slide.id}:tr`) : [])
      ]
    })
  )
}

// Song markdown: only lyric lines are searchable — title/metadata ("#", "##") and section headers ("[Chorus]")
// stay put, since arrangements refer to sections by label.
function onLyricLine(text: string, at: number): boolean {
  const line = text.slice(text.lastIndexOf('\n', at - 1) + 1, (text.indexOf('\n', at) + 1 || text.length + 1) - 1).trim()
  return !line.startsWith('#') && !/^\[[^\]]+\]$/.test(line)
}

const fieldKey = (h: FindHit) => h.key.slice(0, h.key.lastIndexOf(':'))

// Ranges per field, so several hits in one text are replaced together.
function byField(hits: FindHit[]) {
  const map = new Map<string, { hit: FindHit; ranges: [number, number][] }>()
  for (const h of hits) {
    const k = fieldKey(h)
    const entry = map.get(k) ?? { hit: h, ranges: [] }
    entry.ranges.push([h.start, h.end])
    map.set(k, entry)
  }
  return [...map.values()]
}

export function replaceInPresentations(presentations: Presentation[], hits: FindHit[], replacement: string): Presentation[] {
  const fields = byField(hits.filter((h) => h.target.kind === 'slide'))
  if (!fields.length) return presentations
  const at = new Date().toISOString()
  return presentations.map((p) => {
    const mine = fields.filter((f) => f.hit.target.kind === 'slide' && f.hit.target.presId === p.id)
    if (!mine.length) return p
    const slides = p.slides.map((slide) => {
      let next = slide
      for (const { hit, ranges } of mine) {
        const t = hit.target
        if (t.kind !== 'slide' || t.slideId !== slide.id) continue
        const text = replaceRanges(hit.text, ranges, replacement)
        next =
          t.field === 'translation'
            ? { ...next, translation: text }
            : { ...next, textBlocks: next.textBlocks.map((b) => (b.id === t.blockId ? { ...b, content: text } : b)) }
      }
      return next
    })
    return { ...p, slides, updatedAt: at }
  })
}

// Songs: the markdown is the source of truth, so slides/arrangements are rebuilt from the edited markdown.
export function replaceInSongs(songs: Song[], hits: FindHit[], replacement: string): Song[] {
  const fields = byField(hits.filter((h) => h.target.kind === 'song'))
  if (!fields.length) return songs
  const at = new Date().toISOString()
  return songs.map((song) => {
    const f = fields.find((x) => x.hit.target.kind === 'song' && x.hit.target.songId === song.id)
    if (!f) return song
    const rawMarkdown = replaceRanges(f.hit.text, f.ranges, replacement)
    return { ...song, ...songFieldsFromMarkdown(rawMarkdown, song), rawMarkdown, updatedAt: at }
  })
}

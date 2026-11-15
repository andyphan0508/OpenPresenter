import type { Slide, SongSection } from '../types'
import { itemOfSlide } from './serviceItems'
import { sectionTypeOf } from './songMarkdown'

// ProPresenter 6 slide hot keys: a letter a–z on a slide, pressed in Show mode to jump to it.

export const HOT_KEYS = 'abcdefghijklmnopqrstuvwxyz'.split('')

// "C", " c ", "Đ" → "c" / "d"; anything that isn't a letter → undefined.
export function toHotKey(input: string): string | undefined {
  const c = input.trim().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase()[0]
  return c && /[a-z]/.test(c) ? c : undefined
}

// Give `slideId` the key (undefined = remove). A key is unique within one service item (one song),
// so the slide that had it before loses it — like reassigning in ProPresenter.
export function withHotKey(slides: Slide[], slideId: string, key: string | undefined): Slide[] {
  const item = new Set(itemOfSlide(slides, slideId)?.slides.map((s) => s.id))
  return slides.map((s) =>
    s.id === slideId ? { ...s, hotKey: key } : key && item.has(s.id) && s.hotKey === key ? { ...s, hotKey: undefined } : s
  )
}

// The slide a key press goes to: inside the item being shown (live, else current) first — each song has its
// own "c" for chorus — then the first one anywhere in the service. A key shared by repeats of a section
// (chorus after every verse) goes to the next repeat after the live slide, so → then continues correctly.
export function hotKeyTarget(slides: Slide[], key: string, anchorId: string | null): Slide | undefined {
  const item = anchorId ? itemOfSlide(slides, anchorId) : undefined
  if (item) {
    const at = item.slides.findIndex((s) => s.id === anchorId)
    const hits = item.slides.filter((s) => s.hotKey === key)
    const next = hits.find((s) => item.slides.indexOf(s) > at) ?? hits[0]
    if (next) return next
  }
  return slides.find((s) => s.hotKey === key)
}

// ProPresenter 6 group-label hot keys. Verses have none: they are stepped through with →
// (and "number + Enter" reaches any slide).
export const SECTION_HOT_KEYS: Partial<Record<SongSection, string>> = {
  chorus: 'c',
  'pre-chorus': 'p',
  bridge: 'b',
  intro: 'i',
  outro: 'e',
  tag: 't'
}

const sectionOf = (s: Slide): SongSection | undefined => s.sectionType ?? (s.label ? sectionTypeOf(s.label) : undefined)

/**
 * Keys from the slides' labels for ONE service item: the first slide of each labeled section gets its key
 * ("ĐK" → C, "Cầu nối" → B, "Kết" → E…); repeats of the same section share it. Keys set by hand are kept,
 * and a letter already used by hand for something else is not reused.
 */
export function labelHotKeys(itemSlides: Slide[]): Slide[] {
  const manual = new Map(itemSlides.filter((s) => s.hotKey).map((s) => [s.hotKey!, s.label]))
  return itemSlides.map((s, i) => {
    if (s.hotKey || !s.label) return s
    const key = SECTION_HOT_KEYS[sectionOf(s)!]
    const startsSection = i === 0 || itemSlides[i - 1].label !== s.label
    if (!key || !startsSection) return s
    if (manual.has(key) && manual.get(key) !== s.label) return s
    return { ...s, hotKey: key }
  })
}

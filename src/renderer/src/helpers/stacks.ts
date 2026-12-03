import { v4 as uuidv4 } from 'uuid'
import type { Slide, SlideGroup } from '../types'
import { serviceItems } from './serviceItems'
import { createBlankSlide } from './slideFactory'

export interface Edit {
  slides: Slide[]
  id: string // new slide id ('' when nothing changed)
}

// Blank slide that looks like the stack it joins (theme + background of the reference slide).
const blankLike = (ref: Slide, group: SlideGroup): Slide => {
  const blank = createBlankSlide()
  return {
    ...blank,
    textBlocks: blank.textBlocks.map((b) => ({ ...b, content: '' })), // empty, not the editor placeholder
    background: ref.background,
    themeId: ref.themeId,
    group
  }
}

// New blank slide inside item `key`, right after `afterId` (default: the item's last slide).
// An ungrouped single slide first becomes a stack of its own ('text' only changes the header icon).
export function addSlideToItem(slides: Slide[], key: string, afterId?: string): Edit {
  const item = serviceItems(slides).find((i) => i.key === key)
  if (!item) return { slides, id: '' }
  const group: SlideGroup = item.group ?? { id: uuidv4(), title: 'Slide', kind: 'text' }
  const ref = item.slides[item.slides.length - 1]
  const anchor = item.slides.find((s) => s.id === afterId) ?? ref
  const fresh = blankLike(ref, group)
  const out = slides.flatMap((s) => {
    const base = !item.group && s.id === ref.id ? { ...s, group } : s
    return s.id === anchor.id ? [base, fresh] : [base]
  })
  return { slides: out, id: fresh.id }
}

// New ungrouped blank slide (= new stack) right after item `key`; null = at the end.
export function addStackAfter(slides: Slide[], key: string | null): Edit {
  const fresh = createBlankSlide()
  const items = serviceItems(slides)
  const at = key === null ? items.length : items.findIndex((i) => i.key === key) + 1
  if (key !== null && at === 0) return { slides, id: '' }
  items.splice(at, 0, { key: fresh.id, slides: [fresh] })
  return { slides: items.flatMap((i) => i.slides), id: fresh.id }
}

// Rename item `key`; an ungrouped slide becomes a 'text' stack with that title.
export function renameItem(slides: Slide[], key: string, title: string): Slide[] {
  const item = serviceItems(slides).find((i) => i.key === key)
  const name = title.trim()
  if (!item || !name) return slides
  const group: SlideGroup = item.group ? { ...item.group, title: name } : { id: uuidv4(), title: name, kind: 'text' }
  const ids = new Set(item.slides.map((s) => s.id))
  return slides.map((s) => (ids.has(s.id) ? { ...s, group } : s))
}

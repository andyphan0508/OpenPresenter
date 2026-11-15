import type { Slide } from '../types'
import { itemOfSlide } from './serviceItems'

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
// own "c" for chorus — then the first one anywhere in the service.
export function hotKeyTarget(slides: Slide[], key: string, anchorId: string | null): Slide | undefined {
  const item = anchorId ? itemOfSlide(slides, anchorId) : undefined
  return item?.slides.find((s) => s.hotKey === key) ?? slides.find((s) => s.hotKey === key)
}

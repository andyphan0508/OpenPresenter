import { mediaBackground } from '../api/media'
import type { MediaItem, Slide, SlideGroup } from '../types'
import { v4 as uuidv4 } from 'uuid'
import { createBlankSlide, duplicateSlide } from './slideFactory'

// Slide-grid drag & drop, paste and media drops. Moves keep slide ids (the live slide and
// weekly-program signatures depend on them); copies always get fresh ids.

/**
 * Move `ids` (in their current order) before/after `targetId`. They join the target's service item
 * (its group). `targetId` null = to the end of the service, keeping their own group.
 */
export function moveSlides(slides: Slide[], ids: string[], targetId: string | null, place: 'before' | 'after' = 'before'): Slide[] {
  const set = new Set(ids)
  if (targetId && set.has(targetId)) return slides
  const target = targetId ? slides.find((s) => s.id === targetId) : undefined
  if (targetId && !target) return slides
  const moving = slides.filter((s) => set.has(s.id)).map((s) => (target ? { ...s, group: target.group } : s))
  if (!moving.length) return slides
  const rest = slides.filter((s) => !set.has(s.id))
  const at = target ? rest.indexOf(target) + (place === 'after' ? 1 : 0) : rest.length
  return [...rest.slice(0, at), ...moving, ...rest.slice(at)]
}

/**
 * Copies for paste / drop-copy: fresh slide + text-block ids. With an anchor they join its item;
 * without one, copied groups get new ids so the copy is a separate item from the original.
 */
export function cloneSlides(source: Slide[], anchor?: Slide): Slide[] {
  const groups = new Map<string, SlideGroup>()
  return source.map((s) => {
    const copy = duplicateSlide(s)
    if (anchor) return { ...copy, group: anchor.group }
    if (!s.group) return copy
    if (!groups.has(s.group.id)) {
      const { programItem: _p, ...rest } = s.group
      groups.set(s.group.id, { ...rest, id: uuidv4() })
    }
    return { ...copy, group: groups.get(s.group.id) }
  })
}

// Insert `extra` after `anchorId` (or at the end).
export function insertAfter(slides: Slide[], extra: Slide[], anchorId: string | null): Slide[] {
  const at = anchorId ? slides.findIndex((s) => s.id === anchorId) + 1 : slides.length
  return at <= 0 && anchorId ? [...slides, ...extra] : [...slides.slice(0, at), ...extra, ...slides.slice(at)]
}

// A slide that is just a media item (dragged from the media bin onto the grid): no text, labeled by name.
// Audio items become a slide with an audio cue.
export function mediaSlide(item: MediaItem, anchor?: Slide): Slide {
  const base = { ...createBlankSlide(), textBlocks: [], label: item.name, group: anchor?.group }
  // Audio: keeps the default black background and plays through a cue (no visual layer).
  return item.type === 'audio' ? { ...base, cues: [{ type: 'audio', mediaId: item.id }] } : { ...base, background: mediaBackground(item) }
}

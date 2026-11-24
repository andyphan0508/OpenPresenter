import type { Slide, Song } from '../types'
import { orderedSections } from './arrangement'
import { labelHotKeys } from './hotKeys'
import { createThemedSlide } from './slideFactory'

// Id of the synthetic presentation holding a library song that is live (never stored in `presentations`).
export const LIBRARY_LIVE_ID = 'library'

// A song's slides in sing order, with ids stable per song+position so live state survives re-renders.
export function songPreviewSlides(song: Song, themeId: string, autoHotKeys: boolean): Slide[] {
  const group = { id: song.id, title: song.title, kind: 'song' as const }
  const slides = orderedSections(song).map((s, i) => {
    const slide = createThemedSlide({ label: s.sectionLabel, content: s.content, translation: s.translation, sectionType: s.sectionType }, group, themeId)
    return { ...slide, id: `lib:${song.id}:${i}`, textBlocks: slide.textBlocks.map((b, j) => ({ ...b, id: `lib:${song.id}:${i}:${j}` })) }
  })
  return autoHotKeys ? labelHotKeys(slides) : slides
}

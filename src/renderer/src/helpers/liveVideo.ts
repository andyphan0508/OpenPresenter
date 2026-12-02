import { LIBRARY_LIVE_ID } from './libraryShow'
import { liveSlideOf } from '../hooks/useSelectors'
import type { AppState } from '../store'

// Where the video on the audience screen comes from, so "Lặp lại" changes the right thing:
// the media layer (a media-bin item), the slide's theme, the slide's own background, or a library song snapshot.
export type LiveVideoSource =
  | { kind: 'media'; id: string; loop: boolean }
  | { kind: 'theme'; id: string; loop: boolean }
  | { kind: 'slide'; presId: string; slideId: string; loop: boolean }
  | { kind: 'library'; slideId: string; loop: boolean }

// Media-bin videos loop unless the operator turned it off (older items may store loop: false).
export const mediaLoops = (item: { loop?: boolean }) => item.loop !== false

export function liveVideoSource(s: AppState): LiveVideoSource | null {
  if (s.layers.media === false) return null
  const media = s.media.find((m) => m.id === s.liveMediaId)
  if (media) return media.type === 'video' ? { kind: 'media', id: media.id, loop: mediaLoops(media) } : null
  const slide = liveSlideOf(s)
  if (!slide) return null
  const theme = slide.themeId ? s.themes.find((t) => t.id === slide.themeId) : undefined
  if (theme) return theme.background.type === 'video' ? { kind: 'theme', id: theme.id, loop: theme.background.loop } : null
  if (slide.background.type !== 'video') return null
  return s.livePresentationId === LIBRARY_LIVE_ID
    ? { kind: 'library', slideId: slide.id, loop: slide.background.loop }
    : { kind: 'slide', presId: s.livePresentationId ?? '', slideId: slide.id, loop: slide.background.loop }
}

// Flip looping of the live video at its source. Returns the new state (null = no live video).
export function toggleLiveLoop(get: () => AppState, set: (patch: Partial<AppState>) => void): boolean | null {
  const s = get()
  const src = liveVideoSource(s)
  if (!src) return null
  const loop = !src.loop
  const flip = <T extends { type: string }>(bg: T): T => (bg.type === 'video' ? { ...bg, loop } : bg)
  if (src.kind === 'media') s.updateMedia(src.id, { loop })
  else if (src.kind === 'theme') s.updateTheme(src.id, { background: flip(s.themes.find((t) => t.id === src.id)!.background) })
  else if (src.kind === 'slide') s.updateSlides(src.presId, [src.slideId], (x) => ({ ...x, background: flip(x.background) }))
  else if (s.libraryShow) {
    set({ libraryShow: { ...s.libraryShow, slides: s.libraryShow.slides.map((x) => (x.id === src.slideId ? { ...x, background: flip(x.background) } : x)) } })
  }
  return loop
}

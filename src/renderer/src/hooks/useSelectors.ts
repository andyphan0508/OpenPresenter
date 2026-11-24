import { LIBRARY_LIVE_ID } from '../helpers/libraryShow'
import { useStore, type AppState } from '../store'

export const useCurrentPresentation = () =>
  useStore((s) => s.presentations.find((p) => p.id === s.currentPresentationId))

// The service on air: the live slide's service, else the one on screen (what ←/→ would start).
export const livePresentation = (s: AppState) =>
  s.livePresentationId === LIBRARY_LIVE_ID && s.liveSlideId
    ? s.libraryShow ?? undefined
    : s.presentations.find((p) => p.id === (s.liveSlideId ? (s.livePresentationId ?? s.currentPresentationId) : s.currentPresentationId))

export const useLivePresentation = () => useStore(livePresentation)

// Looked up in the live service, not the open one — opening another service must never blank the output.
export const liveSlideOf = (s: AppState) => livePresentation(s)?.slides.find((sl) => sl.id === s.liveSlideId)
export const useLiveSlide = () => useStore(liveSlideOf)

export const useCurrentSlide = () =>
  useStore((s) => s.presentations.find((p) => p.id === s.currentPresentationId)?.slides.find((sl) => sl.id === s.currentSlideId))

export const useSelectedSong = () => useStore((s) => s.songs.find((song) => song.id === s.selectedSongId))

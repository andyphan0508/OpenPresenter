import { ALL_LAYERS_ON } from '../../constants/defaults'
import { LIBRARY_LIVE_ID } from '../../helpers/libraryShow'
import { itemOfSlide } from '../../helpers/serviceItems'
import type { ClearTarget, MediaClock, OutputLayers, Presentation, Slide, Song } from '../../types'
import type { AppState, SliceCreator } from '../types'

// What is on the audience screen right now.
export interface LiveSlice {
  liveSlideId: string | null
  // The service the live slide belongs to: the operator may open another service to prepare it
  // while this one keeps playing (output, stage, remote, ←/→ all follow the live service).
  livePresentationId: string | null
  // Frozen copy of a library song projected from its preview (not a document: no undo, no autosave).
  libraryShow: Presentation | null
  layers: OutputLayers
  liveMediaId: string | null
  liveAudioId: string | null // audio item playing (own layer: survives slide changes; never a visual background)
  activePropIds: string[]
  activeMessageId: string | null
  mediaClock: MediaClock | null
  logoOn: boolean // the media layer holds the logo (shown with fit: contain)

  goLive: (slideId: string | null) => void
  goLiveLibrary: (song: Song, slides: Slide[], slideId: string) => void
  goNext: () => void
  goPrev: () => void
  clear: (target: ClearTarget) => void
  setLiveMedia: (mediaId: string | null) => void
  setLiveAudio: (mediaId: string | null) => void // same id = no-op (restart is the transport's job)
  showLogo: () => boolean // false = no logo configured
  toggleProp: (propId: string) => void
  setActiveMessage: (messageId: string | null) => void
  setMediaClock: (clock: MediaClock | null) => void
}

export const createLiveSlice: SliceCreator<LiveSlice> = (set, get) => {
  const step = (dir: 1 | -1) => {
    const { liveSlideId, currentSlideId, livePresentationId, presentations, libraryShow } = get()
    // Continue in the live service (or library song); with nothing live, start in the one on screen.
    const livePres = liveSlideId ? (livePresentationId === LIBRARY_LIVE_ID ? libraryShow : presentations.find((p) => p.id === livePresentationId)) ?? undefined : undefined
    const slides = (livePres ?? get().getCurrentPresentation())?.slides ?? []
    const idx = slides.findIndex((s) => s.id === liveSlideId)
    // Nothing live yet: start from the selected slide (or the first one). Disabled slides are skipped.
    const from = idx < 0 ? Math.max(0, slides.findIndex((s) => s.id === currentSlideId)) : idx + dir
    for (let i = from; i >= 0 && i < slides.length; i += idx < 0 ? 1 : dir) {
      if (!slides[i].disabled) return get().goLive(slides[i].id)
    }
  }

  // Cues of the slide that just went live, in a fixed order: clears, then media / audio, timers, messages.
  // References to deleted media / timers / messages are ignored. The slide's own text is never cleared.
  const runCues = (slide: Slide) => {
    const cues = slide.cues ?? []
    if (!cues.length) return
    const st = get()
    const patch: Partial<AppState> = {}
    for (const c of cues) {
      if (c.type !== 'clear') continue
      if (c.what === 'media' || c.what === 'all') Object.assign(patch, { liveMediaId: null, logoOn: false })
      if (c.what === 'props' || c.what === 'all') patch.activePropIds = []
      if (c.what === 'messages' || c.what === 'all') patch.activeMessageId = null
      if (c.what === 'audio' || c.what === 'all') Object.assign(patch, { liveAudioId: null, audioQueue: null })
    }
    for (const c of cues) {
      if (c.type === 'media' && st.media.some((m) => m.id === c.mediaId && m.type !== 'audio')) Object.assign(patch, { liveMediaId: c.mediaId, logoOn: false })
      if (c.type === 'audio' && st.media.some((m) => m.id === c.mediaId && m.type === 'audio')) Object.assign(patch, { liveAudioId: c.mediaId, audioQueue: null }) // a cue interrupts the playlist (its resume point stays)
      if (c.type === 'message' && st.messages.some((m) => m.id === c.messageId)) patch.activeMessageId = c.messageId
    }
    set(patch)
    for (const c of cues) if (c.type === 'timer' && st.timers.some((t) => t.id === c.timerId)) st.timerCommand(c.timerId, 'start')
  }

  return {
    liveSlideId: null,
    livePresentationId: null,
    libraryShow: null,
    layers: ALL_LAYERS_ON,
    liveMediaId: null,
    liveAudioId: null,
    activePropIds: [],
    activeMessageId: null,
    mediaClock: null,
    logoOn: false,

    // Taking a slide live brings the slide layers back (like ProPresenter after a Clear Slide).
    goLive: (slideId) => {
      const s = get()
      // The open service first (same ids can't repeat, but it is the common case), then any other.
      const owner =
        (slideId && s.presentations.find((p) => p.id === s.currentPresentationId && p.slides.some((x) => x.id === slideId))) ||
        (slideId ? s.presentations.find((p) => p.slides.some((x) => x.id === slideId)) : undefined)
      const lib = !owner && slideId && s.libraryShow?.slides.some((x) => x.id === slideId) ? s.libraryShow : null
      const slide = (owner ?? lib)?.slides.find((x) => x.id === slideId)
      if (slide?.disabled) return // "Tắt slide": never on screen, from any trigger
      const changed = slideId !== s.liveSlideId
      // A slide going live inside a collapsed stack expands that stack (the operator can fold it again).
      const itemKey = owner && s.collapsedItems.length ? itemOfSlide(owner.slides, slideId!)?.key : undefined
      set({
        ...(itemKey && s.collapsedItems.includes(itemKey) ? { collapsedItems: s.collapsedItems.filter((k) => k !== itemKey) } : {}),
        liveSlideId: slideId,
        livePresentationId: owner ? owner.id : lib ? LIBRARY_LIVE_ID : null,
        ...(lib ? {} : { libraryShow: null }),
        layers: ALL_LAYERS_ON,
        // Select it only where the operator is looking; a live service in the background keeps their view.
        ...(slideId && owner?.id === s.currentPresentationId ? { currentSlideId: slideId } : {}),
        // Leaving the logo: a slide replaces it (it would otherwise sit behind the lyrics).
        ...(s.logoOn ? { logoOn: false, liveMediaId: null } : {})
      })
      // Cues fire when the slide changes — re-clicking the live slide (e.g. after F2) doesn't restart timers.
      if (slide && changed) runCues(slide)
    },

    goLiveLibrary: (song, slides, slideId) => {
      const stamp = new Date().toISOString()
      set({ libraryShow: { id: LIBRARY_LIVE_ID, name: song.title, slides, createdAt: stamp, updatedAt: stamp } })
      get().goLive(slideId)
    },

    goNext: () => step(1),
    goPrev: () => step(-1),

    clear: (target) => {
      switch (target) {
        case 'all':
          return set({ liveSlideId: null, livePresentationId: null, libraryShow: null, liveMediaId: null, liveAudioId: null, audioQueue: null, logoOn: false, activePropIds: [], activeMessageId: null, layers: ALL_LAYERS_ON })
        case 'text':
          return set((s) => ({ layers: { ...s.layers, text: false } }))
        case 'media':
          return set((s) => ({ liveMediaId: null, logoOn: false, layers: { ...s.layers, media: false } }))
        case 'audio':
          return set({ liveAudioId: null, audioQueue: null })
        case 'props':
          return set({ activePropIds: [] })
        case 'messages':
          return set({ activeMessageId: null })
      }
    },

    setLiveAudio: (mediaId) => get().liveAudioId !== mediaId && set({ liveAudioId: mediaId, audioQueue: null }), // a single track leaves the playlist (audioResume stays)

    setLiveMedia: (mediaId) => set((s) => ({ liveMediaId: mediaId, logoOn: false, layers: { ...s.layers, media: true } })),

    // ProPresenter 6 "Logo" (F6): blank the slide and show the church logo as the only thing on screen.
    showLogo: () => {
      const logo = get().media.find((m) => m.id === get().settings.logoMediaId)
      if (!logo) return false
      set({ liveSlideId: null, livePresentationId: null, libraryShow: null, liveMediaId: logo.id, logoOn: true, layers: ALL_LAYERS_ON })
      return true
    },

    toggleProp: (propId) =>
      set((s) => ({
        activePropIds: s.activePropIds.includes(propId)
          ? s.activePropIds.filter((id) => id !== propId)
          : [...s.activePropIds, propId]
      })),

    setActiveMessage: (messageId) => set({ activeMessageId: messageId }),

    setMediaClock: (mediaClock) => set({ mediaClock })
  }
}

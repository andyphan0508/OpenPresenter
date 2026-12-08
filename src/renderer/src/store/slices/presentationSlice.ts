import { v4 as uuidv4 } from 'uuid'
import { DEFAULT_TEXT_BLOCK } from '../../constants/defaults'
import { itemCue, mergeProgramSlides, programName, type Program, type ResolvedItem } from '../../helpers/program'
import { moveItem, moveItemTo, removeItem, serviceItems } from '../../helpers/serviceItems'
import { addSlideToItem, addStackAfter, renameItem } from '../../helpers/stacks'
import { cloneSlides, insertAfter, mediaSlide, moveSlides } from '../../helpers/slideMoves'
import { createBlankSlide, createThemedSlide, duplicateSlide, songItems, type GroupItem } from '../../helpers/slideFactory'
import { labelHotKeys, withHotKey } from '../../helpers/hotKeys'
import { nextSunday, serviceName } from '../../helpers/serviceDates'
import { detachTheme } from '../../helpers/theme'
import { t } from '../../i18n'
import type { MediaItem, Presentation, Slide, SlideGroup, SlideTransition, Song, TextBlock } from '../../types'
import type { AppState, SliceCreator } from '../types'

// Presentations = services (buổi nhóm); slides grouped into service items.
export interface PresentationSlice {
  presentations: Presentation[]
  currentPresentationId: string | null
  currentSlideId: string | null

  createPresentation: (name: string) => string
  deletePresentation: (id: string) => void
  duplicatePresentation: (id: string) => string
  renamePresentation: (id: string, name: string) => void
  setCurrentPresentation: (id: string | null) => void
  setCurrentSlide: (slideId: string | null) => void

  addSlide: (presId: string) => string
  // Stacks: new slide inside an item (after `afterSlideId`, default its end) / new stack after an item (null = end) / rename. Id '' = no-op.
  addSlideToItem: (presId: string, itemKey: string, afterSlideId?: string) => string
  addStackAfter: (presId: string, itemKey: string | null) => string
  renameItem: (presId: string, itemKey: string, title: string) => void
  updateSlide: (presId: string, slideId: string, updates: Partial<Slide>) => void
  setAllTransitions: (presId: string, transition: SlideTransition) => void
  deleteSlide: (presId: string, slideId: string) => void
  // Bulk edits: one store update for every listed slide (one undo step).
  updateSlides: (presId: string, slideIds: string[], fn: (slide: Slide) => Slide) => void
  deleteSlides: (presId: string, slideIds: string[]) => void
  replaceItemSlides: (presId: string, itemKey: string, slides: Slide[]) => void // reflow editor
  setSlideHotKey: (presId: string, slideId: string, key: string | undefined) => void
  // Drag & drop / clipboard (ids of moved slides are kept; pasted and media slides are new)
  moveSlides: (presId: string, ids: string[], targetId: string | null, place?: 'before' | 'after') => void
  moveItemTo: (presId: string, itemKey: string, beforeKey: string | null) => void
  pasteSlides: (presId: string, source: Slide[], anchorId: string | null) => string[]
  insertMediaSlide: (presId: string, media: MediaItem, anchorId: string | null) => string
  labelItemHotKeys: (presId: string, itemKey: string) => number // keys added
  duplicateSlide: (presId: string, slideId: string) => void
  detachSlideTheme: (presId: string, slideId: string) => void

  addTextBlock: (presId: string, slideId: string) => string
  updateTextBlock: (presId: string, slideId: string, blockId: string, updates: Partial<TextBlock>) => void
  deleteTextBlock: (presId: string, slideId: string, blockId: string) => void

  addSlideGroup: (presId: string, title: string, kind: SlideGroup['kind'], items: GroupItem[], themeId: string) => string | undefined
  addSongToService: (presId: string, song: Song) => string | undefined
  applyProgram: (program: Program, resolved: ResolvedItem[]) => string
  moveGroup: (presId: string, key: string, dir: -1 | 1) => void
  deleteGroup: (presId: string, key: string) => void
  updateGroup: (presId: string, groupId: string, updates: Partial<SlideGroup>) => void
  setGroupTheme: (presId: string, groupId: string, themeId: string) => void

  getCurrentPresentation: () => Presentation | undefined
  getCurrentSlide: () => Slide | undefined
}

const now = () => new Date().toISOString()

// Replace one presentation's slides, stamping updatedAt.
const withSlides = (state: AppState, presId: string, fn: (slides: Slide[]) => Slide[]) => ({
  presentations: state.presentations.map((p) =>
    p.id === presId ? { ...p, slides: fn(p.slides), updatedAt: now() } : p
  )
})

const mapSlide = (slides: Slide[], slideId: string, fn: (s: Slide) => Slide) =>
  slides.map((s) => (s.id === slideId ? fn(s) : s))

export const createPresentationSlice: SliceCreator<PresentationSlice> = (set, get) => ({
  presentations: [],
  currentPresentationId: null,
  currentSlideId: null,

  createPresentation: (name) => {
    const pres: Presentation = { id: uuidv4(), name, slides: [], createdAt: now(), updatedAt: now() }
    set((s) => ({ presentations: [...s.presentations, pres], currentPresentationId: pres.id, currentSlideId: null }))
    return pres.id
  },

  deletePresentation: (id) =>
    set((s) => ({
      presentations: s.presentations.filter((p) => p.id !== id),
      currentPresentationId: s.currentPresentationId === id ? null : s.currentPresentationId,
      // Deleting the service on air takes its slide off the screen instead of leaving a dangling id.
      ...(s.livePresentationId === id ? { liveSlideId: null, livePresentationId: null } : {})
    })),

  duplicatePresentation: (id) => {
    const src = get().presentations.find((p) => p.id === id)
    if (!src) return id
    const groupIds = new Map<string, string>()
    const slides = src.slides.map((sl) => {
      const copy = duplicateSlide(sl)
      if (!sl.group) return copy
      if (!groupIds.has(sl.group.id)) groupIds.set(sl.group.id, uuidv4())
      const { programItem: _drop, ...group } = sl.group
      return { ...copy, group: { ...group, id: groupIds.get(sl.group.id)! } }
    })
    const { program: _p, ...rest } = src
    const names = get().presentations.map((p) => p.name)
    const dated = serviceName(nextSunday(new Date()))
    const pres: Presentation = {
      ...rest, id: uuidv4(), slides, name: names.includes(dated) ? t('{name} (bản sao)', { name: src.name }) : dated, createdAt: now(), updatedAt: now()
    }
    set((s) => ({ presentations: [...s.presentations, pres] }))
    get().setCurrentPresentation(pres.id)
    return pres.id
  },

  renamePresentation: (id, name) =>
    set((s) => ({ presentations: s.presentations.map((p) => (p.id === id ? { ...p, name, updatedAt: now() } : p)) })),

  setCurrentPresentation: (id) => {
    const pres = get().presentations.find((p) => p.id === id)
    set({ currentPresentationId: id, currentSlideId: pres?.slides[0]?.id ?? null, selectedSlideIds: [], selectionAnchor: null })
  },

  setCurrentSlide: (slideId) => set({ currentSlideId: slideId }),

  addSlide: (presId) => {
    const slide = createBlankSlide()
    set((s) => ({ ...withSlides(s, presId, (slides) => [...slides, slide]), currentSlideId: slide.id }))
    return slide.id
  },

  addSlideToItem: (presId, itemKey, afterSlideId) => {
    const slides = get().presentations.find((p) => p.id === presId)?.slides ?? []
    const r = addSlideToItem(slides, itemKey, afterSlideId)
    if (r.id) set((s) => ({ ...withSlides(s, presId, () => r.slides), currentSlideId: r.id }))
    return r.id
  },

  addStackAfter: (presId, itemKey) => {
    const slides = get().presentations.find((p) => p.id === presId)?.slides ?? []
    const r = addStackAfter(slides, itemKey)
    if (r.id) set((s) => ({ ...withSlides(s, presId, () => r.slides), currentSlideId: r.id }))
    return r.id
  },

  renameItem: (presId, itemKey, title) => set((s) => withSlides(s, presId, (slides) => renameItem(slides, itemKey, title))),

  updateSlide: (presId, slideId, updates) =>
    set((s) => withSlides(s, presId, (slides) => mapSlide(slides, slideId, (sl) => ({ ...sl, ...updates })))),

  setAllTransitions: (presId, transition) =>
    set((s) => withSlides(s, presId, (slides) => slides.map((sl) => ({ ...sl, transition })))),

  deleteSlide: (presId, slideId) =>
    set((s) => {
      const next = withSlides(s, presId, (slides) => slides.filter((sl) => sl.id !== slideId))
      const wasLive = s.liveSlideId === slideId
      return {
        ...next,
        currentSlideId: s.currentSlideId === slideId ? null : s.currentSlideId,
        selectedSlideIds: s.selectedSlideIds.filter((id) => id !== slideId),
        ...(wasLive ? { liveSlideId: null, livePresentationId: null } : {})
      }
    }),

  updateSlides: (presId, slideIds, fn) => {
    const ids = new Set(slideIds)
    set((s) => withSlides(s, presId, (slides) => slides.map((sl) => (ids.has(sl.id) ? fn(sl) : sl))))
  },

  deleteSlides: (presId, slideIds) =>
    set((s) => {
      const ids = new Set(slideIds)
      const next = withSlides(s, presId, (slides) => slides.filter((sl) => !ids.has(sl.id)))
      const keep = (id: string | null) => (id && !ids.has(id) ? id : null)
      return { ...next, currentSlideId: keep(s.currentSlideId), liveSlideId: keep(s.liveSlideId), selectedSlideIds: [] }
    }),

  setSlideHotKey: (presId, slideId, key) => set((s) => withSlides(s, presId, (slides) => withHotKey(slides, slideId, key))),

  moveSlides: (presId, ids, targetId, place = 'before') =>
    set((s) => withSlides(s, presId, (slides) => moveSlides(slides, ids, targetId, place))),

  moveItemTo: (presId, itemKey, beforeKey) => set((s) => withSlides(s, presId, (slides) => moveItemTo(slides, itemKey, beforeKey))),

  pasteSlides: (presId, source, anchorId) => {
    const anchor = anchorId ? get().presentations.find((p) => p.id === presId)?.slides.find((x) => x.id === anchorId) : undefined
    const copies = cloneSlides(source, anchor)
    set((s) => withSlides(s, presId, (slides) => insertAfter(slides, copies, anchor ? anchor.id : null)))
    return copies.map((c) => c.id)
  },

  insertMediaSlide: (presId, media, anchorId) => {
    const anchor = anchorId ? get().presentations.find((p) => p.id === presId)?.slides.find((x) => x.id === anchorId) : undefined
    const slide = mediaSlide(media, anchor)
    set((s) => ({ ...withSlides(s, presId, (slides) => insertAfter(slides, [slide], anchor ? anchor.id : null)), currentSlideId: slide.id }))
    return slide.id
  },

  labelItemHotKeys: (presId, itemKey) => {
    const before = get().presentations.find((p) => p.id === presId)?.slides ?? []
    const next = serviceItems(before).flatMap((i) => (i.key === itemKey ? labelHotKeys(i.slides) : i.slides))
    const added = next.filter((s, i) => s.hotKey !== before[i]?.hotKey).length
    if (added) set((s) => withSlides(s, presId, () => next))
    return added
  },

  replaceItemSlides: (presId, itemKey, next) =>
    set((s) => {
      const updated = withSlides(s, presId, (slides) => serviceItems(slides).flatMap((i) => (i.key === itemKey ? next : i.slides)))
      const ids = new Set(updated.presentations.find((p) => p.id === presId)?.slides.map((sl) => sl.id))
      const keep = (id: string | null) => (id && ids.has(id) ? id : null)
      return { ...updated, currentSlideId: keep(s.currentSlideId), liveSlideId: keep(s.liveSlideId) }
    }),

  duplicateSlide: (presId, slideId) => {
    const copy = get().presentations.find((p) => p.id === presId)?.slides.find((sl) => sl.id === slideId)
    if (!copy) return
    const dup = duplicateSlide(copy)
    set((s) => ({
      ...withSlides(s, presId, (slides) => slides.flatMap((sl) => (sl.id === slideId ? [sl, dup] : [sl]))),
      currentSlideId: dup.id
    }))
  },

  detachSlideTheme: (presId, slideId) =>
    set((s) => withSlides(s, presId, (slides) => mapSlide(slides, slideId, (sl) => detachTheme(sl, s.themes)))),

  addTextBlock: (presId, slideId) => {
    const block: TextBlock = { ...DEFAULT_TEXT_BLOCK, id: uuidv4() }
    set((s) => withSlides(s, presId, (slides) => mapSlide(slides, slideId, (sl) => ({ ...sl, textBlocks: [...sl.textBlocks, block] }))))
    return block.id
  },

  updateTextBlock: (presId, slideId, blockId, updates) =>
    set((s) =>
      withSlides(s, presId, (slides) =>
        mapSlide(slides, slideId, (sl) => ({
          ...sl,
          textBlocks: sl.textBlocks.map((tb) => (tb.id === blockId ? { ...tb, ...updates } : tb))
        }))
      )
    ),

  deleteTextBlock: (presId, slideId, blockId) =>
    set((s) =>
      withSlides(s, presId, (slides) =>
        mapSlide(slides, slideId, (sl) => ({ ...sl, textBlocks: sl.textBlocks.filter((tb) => tb.id !== blockId) }))
      )
    ),

  addSlideGroup: (presId, title, kind, items, themeId) => {
    const group: SlideGroup = { id: uuidv4(), title, kind }
    const themed = items.map((item) => createThemedSlide(item, group, themeId))
    const newSlides = get().settings.autoHotKeys ? labelHotKeys(themed) : themed
    set((s) => ({
      ...withSlides(s, presId, (slides) => [...slides, ...newSlides]),
      currentSlideId: newSlides[0]?.id ?? s.currentSlideId
    }))
    return newSlides[0]?.id
  },

  addSongToService: (presId, song) =>
    get().addSlideGroup(presId, song.title, 'song', songItems(song), get().settings.songThemeId),

  // Weekly program → a service. Same program again = merge into the existing service, keeping local edits.
  applyProgram: (program, resolved) => {
    const { settings, addSong } = get()
    for (const r of resolved) if (r.newSong) addSong(r.newSong)
    const fresh = resolved.map((r) => {
      const group: SlideGroup = { id: uuidv4(), title: r.title, kind: r.kind, programItem: { id: r.item.id, sig: r.sig } }
      const themeId = r.kind === 'bible' ? settings.bibleThemeId : settings.songThemeId
      const themed = r.slides.map((item) => createThemedSlide(item, group, themeId))
      const slides = settings.autoHotKeys ? labelHotKeys(themed) : themed
      slides[0].notes = itemCue(r.item)
      return { itemId: r.item.id, sig: r.sig, slides }
    })
    const source = { id: program.id, updatedAt: program.updatedAt }
    const existing = get().presentations.find((p) => p.program?.id === program.id)
    if (existing) {
      set((s) => ({
        presentations: s.presentations.map((p) =>
          p.id === existing.id ? { ...p, program: source, slides: mergeProgramSlides(p.slides, fresh), updatedAt: now() } : p
        )
      }))
      get().setCurrentPresentation(existing.id)
      return existing.id
    }
    const pres: Presentation = {
      id: uuidv4(), name: programName(program), program: source, slides: fresh.flatMap((f) => f.slides), createdAt: now(), updatedAt: now()
    }
    set((s) => ({ presentations: [...s.presentations, pres] }))
    get().setCurrentPresentation(pres.id)
    return pres.id
  },

  moveGroup: (presId, key, dir) => set((s) => withSlides(s, presId, (slides) => moveItem(slides, key, dir))),

  deleteGroup: (presId, key) =>
    set((s) => {
      const next = withSlides(s, presId, (slides) => removeItem(slides, key))
      const remaining = next.presentations.find((p) => p.id === presId)?.slides ?? []
      const keep = (id: string | null) => (id && remaining.some((sl) => sl.id === id) ? id : null)
      return { ...next, currentSlideId: keep(s.currentSlideId), liveSlideId: keep(s.liveSlideId) }
    }),

  updateGroup: (presId, groupId, updates) =>
    set((s) =>
      withSlides(s, presId, (slides) =>
        slides.map((sl) => (sl.group?.id === groupId ? { ...sl, group: { ...sl.group, ...updates } } : sl))
      )
    ),

  setGroupTheme: (presId, groupId, themeId) =>
    set((s) => withSlides(s, presId, (slides) => slides.map((sl) => (sl.group?.id === groupId ? { ...sl, themeId } : sl)))),

  getCurrentPresentation: () => {
    const { presentations, currentPresentationId } = get()
    return presentations.find((p) => p.id === currentPresentationId)
  },

  getCurrentSlide: () => get().getCurrentPresentation()?.slides.find((s) => s.id === get().currentSlideId)
})

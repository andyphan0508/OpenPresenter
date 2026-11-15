import type { SliceCreator } from '../types'

export interface Toast {
  id: number
  text: string
  undoable?: boolean // shows an "Hoàn tác" button
}

// Multi-select in the slide grid (⌘/⇧-click) plus the short confirmation shown after bulk edits. Not persisted.
export interface SelectionSlice {
  selectedSlideIds: string[]
  selectionAnchor: string | null
  toast: Toast | null
  slideJump: string // digits typed for "number + Enter" slide jump ('' = closed)

  toggleSlideSelection: (id: string) => void
  selectSlideRange: (ids: string[], id: string) => void // ids = slides in display order
  setSlideSelection: (ids: string[]) => void
  clearSlideSelection: () => void
  showToast: (text: string, undoable?: boolean) => void
  dismissToast: () => void
  setSlideJump: (digits: string) => void
}

export const createSelectionSlice: SliceCreator<SelectionSlice> = (set, get) => ({
  selectedSlideIds: [],
  selectionAnchor: null,
  toast: null,
  slideJump: '',

  toggleSlideSelection: (id) =>
    set((s) => ({
      selectedSlideIds: s.selectedSlideIds.includes(id) ? s.selectedSlideIds.filter((x) => x !== id) : [...s.selectedSlideIds, id],
      selectionAnchor: id
    })),

  // ⇧-click: everything between the anchor (last ⌘-clicked / current slide) and this slide.
  selectSlideRange: (ids, id) => {
    const anchor = get().selectionAnchor ?? get().currentSlideId ?? id
    const [a, b] = [ids.indexOf(anchor), ids.indexOf(id)]
    if (a < 0 || b < 0) return set({ selectedSlideIds: [id], selectionAnchor: id })
    set({ selectedSlideIds: ids.slice(Math.min(a, b), Math.max(a, b) + 1) })
  },

  setSlideSelection: (ids) => set({ selectedSlideIds: ids, selectionAnchor: ids[ids.length - 1] ?? null }),
  clearSlideSelection: () => set({ selectedSlideIds: [], selectionAnchor: null }),

  showToast: (text, undoable) => set({ toast: { id: Date.now(), text, undoable } }),
  dismissToast: () => set({ toast: null }),
  setSlideJump: (slideJump) => set({ slideJump })
})

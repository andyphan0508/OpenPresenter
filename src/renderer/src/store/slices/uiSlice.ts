import type { SliceCreator } from '../types'

export type Mode = 'show' | 'edit'
export type LeftTab = 'service' | 'library'
export type BottomBin = 'bible' | 'media' | 'themes' | 'ocr'
export type RightTab = 'stage' | 'messages' | 'timers' | 'props'
export type Dialog = 'settings' | 'remote' | 'blackmagic' | 'songRepo' | 'shortcuts' | 'pptx' | 'findReplace' | null

// Layout/navigation state of the operator console (not persisted except color scheme).
export interface UiSlice {
  mode: Mode
  leftTab: LeftTab
  selectedSongId: string | null
  bottomBin: BottomBin | null
  rightTab: RightTab
  dialog: Dialog
  colorScheme: 'dark' | 'light'
  collapsedItems: string[] // service item keys shown header-only (UI only: not persisted, not undoable)
  dockOpen: boolean // Pro6 layout: show-controls panel (rightTab) docked at the right

  setMode: (mode: Mode) => void
  setLeftTab: (tab: LeftTab) => void
  selectSong: (id: string | null) => void
  toggleBottomBin: (bin: BottomBin) => void
  setRightTab: (tab: RightTab) => void
  openDialog: (dialog: Dialog) => void
  toggleColorScheme: () => void
  toggleDock: (tab: RightTab) => void
  toggleItemCollapsed: (key: string) => void
  setCollapsedItems: (keys: string[]) => void
}

export const createUiSlice: SliceCreator<UiSlice> = (set) => ({
  mode: 'show',
  leftTab: 'service',
  selectedSongId: null,
  bottomBin: null,
  rightTab: 'stage',
  dialog: null,
  colorScheme: 'dark',
  dockOpen: false,
  collapsedItems: [],

  setMode: (mode) => set({ mode, selectedSlideIds: [], selectionAnchor: null }), // selection lives in the show grid
  setLeftTab: (leftTab) => set({ leftTab }),
  selectSong: (selectedSongId) => set({ selectedSongId }),
  toggleBottomBin: (bin) => set((s) => ({ bottomBin: s.bottomBin === bin ? null : bin })),
  setRightTab: (rightTab) => set({ rightTab }),
  openDialog: (dialog) => set({ dialog }),
  toggleColorScheme: () => set((s) => ({ colorScheme: s.colorScheme === 'dark' ? 'light' : 'dark' })),
  // Same button again closes it; another panel's button switches to it.
  toggleItemCollapsed: (key) => set((s) => ({ collapsedItems: s.collapsedItems.includes(key) ? s.collapsedItems.filter((k) => k !== key) : [...s.collapsedItems, key] })),
  setCollapsedItems: (collapsedItems) => set({ collapsedItems }),
  toggleDock: (tab) => set((s) => (s.dockOpen && s.rightTab === tab ? { dockOpen: false } : { dockOpen: true, rightTab: tab }))
})

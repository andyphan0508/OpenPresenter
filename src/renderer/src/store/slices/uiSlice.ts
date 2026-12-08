import type { SettingsSection } from '../../helpers/settingsSections'
import type { SliceCreator } from '../types'

export type Mode = 'show' | 'edit'
export type LeftTab = 'service' | 'library'
export type BottomBin = 'bible' | 'media' | 'themes' | 'ocr'
export type RightTab = 'audio' | 'stage' | 'messages' | 'timers' | 'props'
export type Dialog = 'songRepo' | 'shortcuts' | 'pptx' | 'clipboard' | 'findReplace' | null

// Layout/navigation state of the operator console (not persisted except color scheme).
export interface UiSlice {
  mode: Mode
  leftTab: LeftTab
  selectedSongId: string | null
  bottomBin: BottomBin | null
  rightTab: RightTab
  dialog: Dialog
  settingsSection: SettingsSection | null // non-null = the settings window is open on that section
  settingsTick: number // bumped by every openSettings() so an already-open window comes to the front
  colorScheme: 'dark' | 'light'
  collapsedItems: string[] // service item keys shown header-only (UI only: not persisted, not undoable)

  setMode: (mode: Mode) => void
  setLeftTab: (tab: LeftTab) => void
  selectSong: (id: string | null) => void
  toggleBottomBin: (bin: BottomBin) => void
  setRightTab: (tab: RightTab) => void
  openDialog: (dialog: Dialog) => void
  openSettings: (section?: SettingsSection) => void
  closeSettings: () => void
  toggleColorScheme: () => void
  toggleItemCollapsed: (key: string) => void
  setCollapsedItems: (keys: string[]) => void
}

export const createUiSlice: SliceCreator<UiSlice> = (set) => ({
  mode: 'show',
  leftTab: 'service',
  selectedSongId: null,
  bottomBin: null,
  rightTab: 'audio',
  dialog: null,
  settingsSection: null,
  settingsTick: 0,
  colorScheme: 'dark',
  collapsedItems: [],

  setMode: (mode) => set({ mode, selectedSlideIds: [], selectionAnchor: null }), // selection lives in the show grid
  setLeftTab: (leftTab) => set({ leftTab }),
  selectSong: (selectedSongId) => set({ selectedSongId }),
  toggleBottomBin: (bin) => set((s) => ({ bottomBin: s.bottomBin === bin ? null : bin })),
  setRightTab: (rightTab) => set({ rightTab }),
  openDialog: (dialog) => set({ dialog }),
  openSettings: (settingsSection = 'general') => set((s) => ({ settingsSection, settingsTick: s.settingsTick + 1 })),
  closeSettings: () => set({ settingsSection: null }),
  toggleColorScheme: () => set((s) => ({ colorScheme: s.colorScheme === 'dark' ? 'light' : 'dark' })),
  toggleItemCollapsed: (key) => set((s) => ({ collapsedItems: s.collapsedItems.includes(key) ? s.collapsedItems.filter((k) => k !== key) : [...s.collapsedItems, key] })),
  setCollapsedItems: (collapsedItems) => set({ collapsedItems })
})

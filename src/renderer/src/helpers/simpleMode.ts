import { useStore } from '../store'
import type { BottomBin, RightTab } from '../store/slices/uiSlice'

// Single source of truth for what Simple mode (Chế độ đơn giản) hides.
export const SIMPLE_HIDDEN_BINS: BottomBin[] = ['bible', 'themes', 'ocr']
export const SIMPLE_HIDDEN_TABS: RightTab[] = ['timers', 'props']
export const SIMPLE_MIN_TILE = 260

export function setSimpleMode(on: boolean): void {
  const s = useStore.getState()
  s.updateSettings({ simpleMode: on, ...(on && s.settings.gridSize < SIMPLE_MIN_TILE ? { gridSize: SIMPLE_MIN_TILE } : {}) })
  if (on && s.bottomBin && SIMPLE_HIDDEN_BINS.includes(s.bottomBin)) s.toggleBottomBin(s.bottomBin)
  if (on && SIMPLE_HIDDEN_TABS.includes(s.rightTab)) s.setRightTab('audio')
}

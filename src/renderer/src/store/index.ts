import { create } from 'zustand'
import { createAudioSlice } from './slices/audioSlice'
import { createAssetsSlice } from './slices/assetsSlice'
import { createControlsSlice } from './slices/controlsSlice'
import { createOcrSlice } from './slices/ocrSlice'
import { createLiveSlice } from './slices/liveSlice'
import { createPresentationSlice } from './slices/presentationSlice'
import { createSelectionSlice } from './slices/selectionSlice'
import { createSettingsSlice } from './slices/settingsSlice'
import { createSongSlice } from './slices/songSlice'
import { createUiSlice } from './slices/uiSlice'
import type { AppState } from './types'

export type { AppState }

export const useStore = create<AppState>()((...a) => ({
  ...createPresentationSlice(...a),
  ...createSongSlice(...a),
  ...createLiveSlice(...a),
  ...createAssetsSlice(...a),
  ...createAudioSlice(...a),
  ...createControlsSlice(...a),
  ...createSettingsSlice(...a),
  ...createUiSlice(...a),
  ...createOcrSlice(...a),
  ...createSelectionSlice(...a)
}))

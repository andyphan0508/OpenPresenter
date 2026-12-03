import type { StateCreator } from 'zustand'
import type { AudioSlice } from './slices/audioSlice'
import type { AssetsSlice } from './slices/assetsSlice'
import type { ControlsSlice } from './slices/controlsSlice'
import type { OcrSlice } from './slices/ocrSlice'
import type { LiveSlice } from './slices/liveSlice'
import type { PresentationSlice } from './slices/presentationSlice'
import type { SelectionSlice } from './slices/selectionSlice'
import type { SettingsSlice } from './slices/settingsSlice'
import type { SongSlice } from './slices/songSlice'
import type { UiSlice } from './slices/uiSlice'

export type AppState = PresentationSlice & SongSlice & LiveSlice & AssetsSlice & AudioSlice & ControlsSlice & SettingsSlice & UiSlice & OcrSlice & SelectionSlice

export type SliceCreator<T> = StateCreator<AppState, [], [], T>

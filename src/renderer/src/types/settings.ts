import type { KeyMode } from '../../../preload'

export type { KeyMode }

export type RemoteAction =
  | { type: 'next' }
  | { type: 'prev' }
  | { type: 'goto'; slideId: string }
  | { type: 'clear'; what: ClearTarget }

export type ClearTarget = 'all' | 'text' | 'media' | 'props' | 'messages' | 'audio'

export type MidiActionType = 'next' | 'prev' | `clear:${ClearTarget}`

export interface MidiMapping {
  action: MidiActionType
  note: number
  channel: number
}

export interface AppSettings {
  remoteEnabled: boolean
  remotePort: number
  remotePin: string
  midiEnabled: boolean
  midiMappings: MidiMapping[]
  songRepoUrl: string
  programApiUrl: string
  songThemeId: string
  bibleThemeId: string
  bibleSecondary: '' | 'kjv'
  gridSize: number // slide tile width in px
  decklinkDevice: number
  decklinkFormat: string // DeckLink display-mode FourCC; must match the switcher's video standard
  decklinkKeyMode: KeyMode
  anthropicApiKey: string // OCR bin; empty = SDK reads ANTHROPIC_API_KEY
  uiLayout: 'pro7' | 'pro6' // operator console arrangement (ProPresenter 7 or 6 style)
  contiguous: boolean // Pro6 layout: whole service in one scroll (true) or only the selected item
  audioVolume: number // 0–1, live audio player
  audioRepeat: 'off' | 'all' | 'one' // audio playlist repeat mode
  logoMediaId: string // F6 / Logo button: media bin item shown full screen; '' = not set
  uiMotion: boolean // press bounce / live pop in the operator window (never affects the output)
  colorTagNames: Record<string, string> // custom names for media color tags (id → name)
  recentFonts: string[] // font picker: last used families, most recent first
  autoHotKeys: boolean // new service items get hot keys from their labels (ĐK → C…), like ProPresenter 6
}

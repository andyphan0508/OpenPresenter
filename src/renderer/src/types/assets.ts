import type { Box, SlideBackground, TextStyle } from './slide'

// Reusable look for song/Bible slides — edit once, every linked slide follows (ProPresenter "Themes").
export interface Theme {
  id: string
  name: string
  background: SlideBackground
  text: TextStyle
  box: Box
  translation: { color: string; scale: number }
  folderId?: string // undefined = "Chưa phân loại"
}

export interface ThemeFolder {
  id: string
  name: string
}

export interface MediaItem {
  id: string
  name: string
  path: string
  type: 'image' | 'video' | 'audio'
  loop?: boolean // videos loop unless set to false (helpers/liveVideo.ts mediaLoops); audio plays once unless true
  tag?: string // color tag id (constants/colorTags.ts)
  role?: 'background' | 'foreground' // ProPresenter bins: behind the lyrics (default) or replacing them
  perf?: VideoPerf // video decode cost on this machine (helpers/videoPerf.ts); rechecked every launch
  originalPath?: string // set while `path` is an optimized copy, so "Khôi phục bản gốc" can switch back
}

// hw = decoded by the GPU / media chip (false = CPU, which is what makes 4K AV1 stutter on weak machines).
export interface VideoPerf {
  codec: string
  width: number
  height: number
  hw: boolean
  checkedAt: number
}

export type PropPosition = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'center'

// Image overlay that stays on screen independent of slides (logo, watermark).
export interface Prop {
  id: string
  name: string
  mediaPath: string
  position: PropPosition
  size: number // % of screen width
}

// Text overlay; "{timer}" in text is replaced by the linked timer's time.
export interface Message {
  id: string
  text: string
  target: 'audience' | 'stage' | 'both'
  timerId?: string
}

export interface Timer {
  id: string
  name: string
  mode: 'countdown' | 'toTime' | 'elapsed'
  durationSec: number
  targetTime: string // "HH:MM" for toTime
  running: boolean
  startedAt?: number // epoch ms when (re)started
  accumulatedSec: number // time already counted before the current run
}

// Ordered list of audio media items for the audio player panel (ids may dangle: the queue skips them).
export interface AudioPlaylist {
  id: string
  name: string
  items: string[] // media ids
}

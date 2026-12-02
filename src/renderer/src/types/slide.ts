import type { SongSection } from './song'

export type SlideBackground =
  | { type: 'color'; value: string }
  | { type: 'image'; url: string; fit: 'cover' | 'contain' | 'fill' }
  | { type: 'video'; url: string; loop: boolean; muted: boolean }

export interface TextStyle {
  fontSize: number
  fontFamily: string
  fontWeight: 'normal' | 'bold'
  fontStyle: 'normal' | 'italic'
  color: string
  textAlign: 'left' | 'center' | 'right'
  textShadow: boolean
  shadowColor: string
  shadowBlur: number
  lineHeight: number
  textTransform: 'none' | 'uppercase' | 'lowercase'
  outline: boolean
  outlineColor: string
  outlineWidth: number
}

// Position/size in % of the 1920×1080 design canvas.
export interface Box {
  x: number
  y: number
  width: number
  height: number
}

export interface TextBlock extends TextStyle, Box {
  id: string
  content: string
}

export interface AutoAdvance {
  seconds: number
  loop: boolean
}

// A run of consecutive slides that came from one song / Bible passage — one item in the service order.
export interface SlideGroup {
  id: string
  title: string
  kind: 'song' | 'bible' | 'text'
  autoAdvance?: AutoAdvance
  // Came from a weekly program (dashboard): which item, and a signature of what was built from it.
  programItem?: { id: string; sig: string }
}

// 'slide' = push in from the right (ProPresenter "Push").
export type SlideTransition = 'none' | 'fade' | 'slide' | 'zoom'

// Actions a slide runs when it goes live (ProPresenter "cues"). Clear cues never touch the slide's own text.
export type SlideCue =
  | { type: 'clear'; what: 'media' | 'props' | 'messages' | 'audio' | 'all' } // all = media + props + messages + audio
  | { type: 'media'; mediaId: string } // put a media-bin item on the media layer
  | { type: 'audio'; mediaId: string } // play a media-bin audio item (keeps playing across slides)
  | { type: 'timer'; timerId: string } // start a countdown
  | { type: 'message'; messageId: string } // show a message

export interface Slide {
  id: string
  background: SlideBackground
  textBlocks: TextBlock[]
  notes: string
  transition: SlideTransition
  duration: number // seconds before going to the next slide by itself (0 = off) — ProPresenter "Go to Next Timer"
  group?: SlideGroup
  label?: string // e.g. "Chorus", "Giăng 3:16"
  sectionType?: SongSection
  translation?: string // second language, rendered under the main text
  themeId?: string // when set, the theme styles text block 0 + background
  hotKey?: string // a–z: press in Show mode to jump here (ProPresenter 6 hot keys)
  color?: string // label-bar color override ("Màu slide"; "Màu nhóm" writes it to every slide with the same label)
  disabled?: boolean // skipped by ←/→ and can't go live ("Tắt slide")
  cues?: SlideCue[]
}

export interface Presentation {
  id: string
  name: string
  slides: Slide[]
  // Synced from a weekly program on the dashboard (see helpers/program.ts).
  program?: { id: string; updatedAt: string }
  createdAt: string
  updatedAt: string
}

import type { Slide, SlideCue } from '../types'

// Slide cues: a cue with the same type + target replaces the old one (no duplicates).
const sameCue = (a: SlideCue, b: SlideCue) =>
  a.type === b.type &&
  (a.type === 'clear' ? a.what === (b as typeof a).what : (a.type === 'media' || a.type === 'audio') ? a.mediaId === (b as typeof a).mediaId : a.type === 'timer' ? a.timerId === (b as typeof a).timerId : a.messageId === (b as typeof a).messageId)

export const addCue = (cues: SlideCue[] | undefined, cue: SlideCue): SlideCue[] => [...(cues ?? []).filter((c) => !sameCue(c, cue)), cue]

export const withCue = (cue: SlideCue) => (slide: Slide): Slide => ({ ...slide, cues: addCue(slide.cues, cue) })

export const withoutCues = (slide: Slide): Slide => ({ ...slide, cues: undefined })

// Short Vietnamese description for tooltips.
export function cueTitle(cue: SlideCue, names: { media: (id: string) => string; timer: (id: string) => string; message: (id: string) => string }): string {
  switch (cue.type) {
    case 'clear': return `Xóa ${{ media: 'nền', props: 'props', messages: 'tin nhắn', audio: 'âm thanh', all: 'tất cả (trừ chữ)' }[cue.what]}`
    case 'media': return `Media: ${names.media(cue.mediaId)}`
    case 'audio': return `Âm thanh: ${names.media(cue.mediaId)}`
    case 'timer': return `Hẹn giờ: ${names.timer(cue.timerId)}`
    case 'message': return `Tin nhắn: ${names.message(cue.messageId)}`
  }
}

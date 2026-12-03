import type { MediaItem, Presentation, Slide, SlideBackground, Theme, VideoPerf } from '../types'

// Which videos cost too much to decode on this machine, and how to swap a file for its optimized copy.
export interface VideoProbe {
  fourcc: string
  codec: string
  width: number
  height: number
}
export type DecodingInfo = (config: {
  type: 'file'
  video: { contentType: string; width: number; height: number; bitrate: number; framerate: number }
}) => Promise<{ supported: boolean; powerEfficient: boolean }>

export const MAX_W = 1920
export const MAX_H = 1080

// Heavy = the browser can play it but only on the CPU (powerEfficient false). Unknown container /
// codec the machine cannot play at all is not flagged: converting would not help (and cannot read it).
export async function measureVideo(probe: VideoProbe | null, decodingInfo: DecodingInfo, now = Date.now()): Promise<VideoPerf> {
  if (!probe) return { codec: '', width: 0, height: 0, hw: true, checkedAt: now }
  let hw = true
  try {
    const info = await decodingInfo({
      type: 'file',
      video: { contentType: `video/mp4; codecs="${probe.codec}"`, width: probe.width, height: probe.height, bitrate: 15e6, framerate: 30 }
    })
    hw = !(info.supported && !info.powerEfficient)
  } catch {
    // API missing or codec string rejected: assume fine.
  }
  return { codec: probe.codec, width: probe.width, height: probe.height, hw, checkedAt: now }
}

export const isHeavy = (m: MediaItem) => m.type === 'video' && m.perf?.hw === false
export const isOversize = (m: MediaItem) => m.type === 'video' && !!m.perf && (m.perf.width > MAX_W || m.perf.height > MAX_H)
export const canOptimize = (m: MediaItem) => !m.originalPath && (isHeavy(m) || isOversize(m))

// Videos with no result yet, or one from before this launch (the GPU / machine may differ).
export const needsPerfCheck = (m: MediaItem, since: number) => m.type === 'video' && (!m.perf || m.perf.checkedAt < since)

// "AV1 3840×2160" for tooltips.
export const perfLabel = (p: VideoPerf) => `${p.codec.split('.')[0].replace(/^av01$/, 'AV1').replace(/^avc1$/, 'H.264').replace(/^hvc1$/, 'HEVC').replace(/^vp09$/, 'VP9').toUpperCase()} ${p.width}×${p.height}`

const swapBg = (bg: SlideBackground, from: string, to: string): SlideBackground => (bg.type === 'video' && bg.url === from ? { ...bg, url: to } : bg)

function swapSlides(slides: Slide[], from: string, to: string): Slide[] {
  let changed = false
  const out = slides.map((s) => {
    const background = swapBg(s.background, from, to)
    if (background === s.background) return s
    changed = true
    return { ...s, background }
  })
  return changed ? out : slides
}

// Slides and themes store the media:// URL, not the media id: every video background using `from` follows to `to`.
// Untouched objects keep their identity, so nothing re-renders (or restarts) needlessly.
export function swapVideoUrl<P extends Pick<Presentation, 'slides'>>(
  presentations: P[],
  themes: Theme[],
  from: string,
  to: string
): { presentations: P[]; themes: Theme[] } {
  const pres = presentations.map((p) => {
    const slides = swapSlides(p.slides, from, to)
    return slides === p.slides ? p : { ...p, slides }
  })
  const th = themes.map((t) => {
    const background = swapBg(t.background, from, to)
    return background === t.background ? t : { ...t, background }
  })
  return { presentations: pres, themes: th }
}

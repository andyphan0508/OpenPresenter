import { mediaLoops } from '../helpers/liveVideo'
import type { MediaItem, SlideBackground } from '../types'

// Served by the main process "media://" protocol, so every window can show local files.
export const mediaUrl = (path: string) => `media://local/${encodeURIComponent(path)}`

// imagesOnly: images; noAudio: images + video (backgrounds); default: everything incl. audio.
export const pickMediaFiles = (imagesOnly = false, noAudio = false, audioOnly = false) => window.api.files.pickMedia(imagesOnly, noAudio, audioOnly)

// Image / video items only — audio is never a background (callers check `item.type !== 'audio'`).
export function mediaBackground(item: MediaItem): SlideBackground {
  return item.type === 'video'
    ? { type: 'video', url: mediaUrl(item.path), loop: mediaLoops(item), muted: false }
    : { type: 'image', url: mediaUrl(item.path), fit: 'cover' }
}

// Real path of a file dropped from Finder / Explorer.
export const pathForFile = (file: File) => window.api.files.pathForFile(file)

// Codec / size of a video file (MP4 / MOV), read by the main process; null when unknown.
export const probeVideo = (path: string) => window.api.media.probe(path)

export type OptimizeResult = Awaited<ReturnType<typeof window.api.media.optimize>>
export const optimizeVideoFile = (src: string) => window.api.media.optimize(src)
export const cancelOptimize = () => window.api.media.cancelOptimize()
export const onOptimizeProgress = (cb: (fraction: number) => void) => window.api.media.onOptimizeProgress(cb)

export const gpuStatus = () => window.api.perf.gpuStatus()
export const setIgnoreGpuBlocklist = (on: boolean) => window.api.perf.setIgnoreBlocklist(on)

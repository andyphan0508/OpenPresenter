import { mediaLoops } from '../helpers/liveVideo'
import type { MediaItem, SlideBackground } from '../types'

// Served by the main process "media://" protocol, so every window can show local files.
export const mediaUrl = (path: string) => `media://local/${encodeURIComponent(path)}`

// imagesOnly: images; noAudio: images + video (backgrounds); default: everything incl. audio.
export const pickMediaFiles = (imagesOnly = false, noAudio = false) => window.api.files.pickMedia(imagesOnly, noAudio)

// Image / video items only — audio is never a background (callers check `item.type !== 'audio'`).
export function mediaBackground(item: MediaItem): SlideBackground {
  return item.type === 'video'
    ? { type: 'video', url: mediaUrl(item.path), loop: mediaLoops(item), muted: false }
    : { type: 'image', url: mediaUrl(item.path), fit: 'cover' }
}

// Real path of a file dropped from Finder / Explorer.
export const pathForFile = (file: File) => window.api.files.pathForFile(file)

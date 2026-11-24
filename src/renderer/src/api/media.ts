import type { MediaItem, SlideBackground } from '../types'

// Served by the main process "media://" protocol, so every window can show local files.
export const mediaUrl = (path: string) => `media://local/${encodeURIComponent(path)}`

export const pickMediaFiles = (imagesOnly = false) => window.api.files.pickMedia(imagesOnly)

export function mediaBackground(item: MediaItem): SlideBackground {
  return item.type === 'video'
    ? { type: 'video', url: mediaUrl(item.path), loop: !!item.loop, muted: false }
    : { type: 'image', url: mediaUrl(item.path), fit: 'cover' }
}

// Real path of a file dropped from Finder / Explorer.
export const pathForFile = (file: File) => window.api.files.pathForFile(file)

import type { DragEvent } from 'react'

// Drag & drop between the slide grid, service list, library and media bin (HTML5 DnD).
// Custom types must be lowercase (Chromium lowercases them) and getData() is empty during dragover —
// so "can drop here?" is decided from dataTransfer.types, the payload is read only on drop.
export const DND = {
  slides: 'application/x-op-slides', // JSON string[] of slide ids (the whole selection when dragging a selected tile)
  item: 'application/x-op-item', // service item key
  song: 'application/x-op-song', // library song id
  media: 'application/x-op-media', // media-bin item id
  theme: 'application/x-op-theme', // theme id (drop on a theme folder to move it)
  audiotrack: 'application/x-op-audiotrack' // position of a track inside the audio playlist being shown
} as const

export type DndKind = keyof typeof DND

export function setDrag(e: DragEvent, kind: DndKind, payload: string | string[], effect: 'move' | 'copy' = 'move'): void {
  e.dataTransfer.setData(DND[kind], typeof payload === 'string' ? payload : JSON.stringify(payload))
  e.dataTransfer.effectAllowed = effect === 'move' ? 'copyMove' : 'copy'
}

export const hasDrag = (e: DragEvent, kind: DndKind) => e.dataTransfer.types.includes(DND[kind])

// Files dragged in from Finder / Explorer.
export const hasFiles = (e: DragEvent) => e.dataTransfer.types.includes('Files')

export function readDrag(e: DragEvent, kind: 'slides'): string[]
export function readDrag(e: DragEvent, kind: Exclude<DndKind, 'slides'>): string
export function readDrag(e: DragEvent, kind: DndKind): string | string[] {
  const raw = e.dataTransfer.getData(DND[kind])
  if (kind !== 'slides') return raw
  try {
    const ids = JSON.parse(raw)
    return Array.isArray(ids) ? ids.filter((x) => typeof x === 'string') : []
  } catch {
    return []
  }
}

// Drop position on a tile / row: first or second half along the axis.
export function dropSide(e: DragEvent, axis: 'x' | 'y' = 'x'): 'before' | 'after' {
  const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
  return axis === 'x' ? (e.clientX < r.left + r.width / 2 ? 'before' : 'after') : e.clientY < r.top + r.height / 2 ? 'before' : 'after'
}

// Media files the media:// protocol can serve (main/services/mediaProtocol.ts).
export const MEDIA_EXTENSIONS = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'mp4', 'm4v', 'mov', 'webm', 'mp3', 'm4a', 'aac', 'wav', 'ogg', 'flac']
export const mediaTypeOf = (path: string): 'image' | 'video' | 'audio' | null => {
  const ext = path.split('.').pop()?.toLowerCase() ?? ''
  if (!MEDIA_EXTENSIONS.includes(ext)) return null
  return ['mp4', 'm4v', 'mov', 'webm'].includes(ext) ? 'video' : ['mp3', 'm4a', 'aac', 'wav', 'ogg', 'flac'].includes(ext) ? 'audio' : 'image'
}

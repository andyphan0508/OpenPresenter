import type { MediaItem } from '../types'

export type AudioRepeat = 'off' | 'all' | 'one'

const playable = (items: string[], media: MediaItem[], i: number) => i >= 0 && i < items.length && media.some((m) => m.id === items[i] && m.type === 'audio')

// First playable track at `from` going in `dir` (ids of deleted / non-audio media are skipped); null = none.
export function resolveTrack(items: string[], media: MediaItem[], from: number, dir: 1 | -1 = 1): number | null {
  for (let i = from; i >= 0 && i < items.length; i += dir) if (playable(items, media, i)) return i
  return null
}

// `auto` = the track ended by itself (repeat "one" replays it); a manual next skips instead.
export function nextTrack(items: string[], media: MediaItem[], index: number, repeat: AudioRepeat, auto: boolean): number | null {
  if (auto && repeat === 'one' && playable(items, media, index)) return index
  return resolveTrack(items, media, index + 1) ?? (repeat === 'all' ? resolveTrack(items, media, 0) : null)
}

// More than 3 s in: restart the current track; otherwise the previous one (the first track restarts).
export function prevTrack(items: string[], media: MediaItem[], index: number, elapsed: number): number | null {
  if (elapsed > 3) return resolveTrack(items, media, index)
  return resolveTrack(items, media, index - 1, -1) ?? resolveTrack(items, media, index)
}

// After the list was edited, keep pointing at the same track (or the one that took its place).
export function reindex(oldItems: string[], newItems: string[], index: number): number {
  const at = newItems.indexOf(oldItems[index])
  return at >= 0 ? at : Math.min(index, newItems.length)
}

// Moves one entry; `to` is the insertion position in the list before the move.
export function moveItem<T>(list: T[], from: number, to: number): T[] {
  const out = [...list]
  const [x] = out.splice(from, 1)
  out.splice(to > from ? to - 1 : to, 0, x)
  return out
}

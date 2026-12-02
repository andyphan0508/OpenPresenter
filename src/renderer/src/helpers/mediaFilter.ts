import type { MediaItem } from '../types'

// Media bin sidebar filter, search and sort. Items without a role count as backgrounds.
export type MediaFilter = { by: 'all' } | { by: 'audio' } | { by: 'role'; role: 'background' | 'foreground' } | { by: 'tag'; tag: string }
export type MediaSort = 'manual' | 'name' | 'type'

export const roleOf = (m: MediaItem) => m.role ?? 'background'

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').toLowerCase()

export function filterMedia(media: MediaItem[], filter: MediaFilter, query: string): MediaItem[] {
  const q = fold(query.trim())
  return media.filter((m) => {
    if (filter.by === 'audio' && m.type !== 'audio') return false
    if (filter.by === 'role' && (m.type === 'audio' || roleOf(m) !== filter.role)) return false
    if (filter.by === 'tag' && m.tag !== filter.tag) return false
    return !q || fold(m.name).includes(q)
  })
}

export function sortMedia(media: MediaItem[], sort: MediaSort): MediaItem[] {
  if (sort === 'manual') return media
  const collator = new Intl.Collator('vi')
  const byName = (a: MediaItem, b: MediaItem) => collator.compare(a.name, b.name)
  return [...media].sort(sort === 'name' ? byName : (a, b) => a.type.localeCompare(b.type) || byName(a, b))
}

export const countAudio = (media: MediaItem[]) => media.filter((m) => m.type === 'audio').length
export const countByTag = (media: MediaItem[], tag: string) => media.filter((m) => m.tag === tag).length

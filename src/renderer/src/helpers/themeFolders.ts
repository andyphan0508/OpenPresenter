import { DEFAULT_THEMES } from '../constants/defaults'
import { t } from '../i18n'
import type { AppSettings, Theme, ThemeFolder } from '../types'
import { norm } from './text'

// "Theme mới", "Theme mới 2", "Theme mới 3"... first free name.
export function uniqueName(base: string, taken: string[]): string {
  if (!taken.includes(base)) return base
  let n = 2
  while (taken.includes(`${base} ${n}`)) n++
  return `${base} ${n}`
}

// Why a theme cannot be deleted, or null when it can.
export function themeDeleteBlock(id: string, settings: Pick<AppSettings, 'songThemeId' | 'bibleThemeId'>): string | null {
  if (DEFAULT_THEMES.some((t) => t.id === id)) return t('Theme có sẵn không thể xóa.')
  if (settings.songThemeId === id) return t('Đang là theme mặc định cho bài hát — hãy chọn theme khác làm mặc định trước.')
  if (settings.bibleThemeId === id) return t('Đang là theme mặc định cho Kinh Thánh — hãy chọn theme khác làm mặc định trước.')
  return null
}

// Themes in a folder ('all' | folder id | null = uncategorized), filtered by a diacritics-insensitive name query.
export function filterThemes(themes: Theme[], folder: 'all' | string | null, query: string): Theme[] {
  const q = norm(query)
  return themes.filter((t) => (folder === 'all' || (t.folderId ?? null) === folder) && (!q || norm(t.name).includes(q)))
}

// Folders (in order) with their themes, then the uncategorized rest — for <optgroup> pickers.
export function groupThemes(themes: Theme[], folders: ThemeFolder[]): { id: string | null; label: string; themes: Theme[] }[] {
  const known = new Set(folders.map((f) => f.id))
  const groups = folders.map((f) => ({ id: f.id as string | null, label: f.name, themes: themes.filter((t) => t.folderId === f.id) }))
  groups.push({ id: null, label: t('Chưa phân loại'), themes: themes.filter((t) => !t.folderId || !known.has(t.folderId)) })
  return groups.filter((g) => g.themes.length)
}

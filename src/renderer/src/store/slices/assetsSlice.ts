import { v4 as uuidv4 } from 'uuid'
import { DEFAULT_THEMES } from '../../constants/defaults'
import { detachTheme } from '../../helpers/theme'
import { swapVideoUrl } from '../../helpers/videoPerf'
import { mediaUrl } from '../../api/media'
import { t } from '../../i18n'
import { themeDeleteBlock, uniqueName } from '../../helpers/themeFolders'
import type { MediaItem, Prop, Theme, ThemeFolder } from '../../types'
import type { SliceCreator } from '../types'

// Reusable look & media: themes, media bin, props.
export interface AssetsSlice {
  themes: Theme[]
  themeFolders: ThemeFolder[]
  media: MediaItem[]
  props: Prop[]

  createTheme: (folderId?: string) => string
  duplicateTheme: (id: string) => string
  updateTheme: (id: string, updates: Partial<Theme>) => void
  moveThemes: (ids: string[], folderId: string | null) => void
  addThemeFolder: (name: string) => string
  renameThemeFolder: (id: string, name: string) => void
  deleteThemeFolder: (id: string) => void
  // Returns why it was refused (built-in / current default), or null when deleted.
  deleteTheme: (id: string) => string | null

  addMedia: (items: Omit<MediaItem, 'id'>[]) => void
  updateMedia: (id: string, updates: Partial<MediaItem>) => void
  removeMedia: (id: string) => void
  // Points a media item at another file (optimized copy / original) and moves every slide & theme video background with it.
  replaceMediaFile: (id: string, path: string, originalPath?: string) => void

  addProp: (prop: Omit<Prop, 'id'>) => void
  updateProp: (id: string, updates: Partial<Prop>) => void
  deleteProp: (id: string) => void
}

export const createAssetsSlice: SliceCreator<AssetsSlice> = (set, get) => ({
  themes: DEFAULT_THEMES,
  themeFolders: [],
  media: [],
  props: [],

  createTheme: (folderId) => {
    const base = structuredClone(DEFAULT_THEMES[0])
    const theme: Theme = { ...base, id: uuidv4(), name: uniqueName(t('Theme mới'), get().themes.map((t) => t.name)), folderId }
    set((s) => ({ themes: [...s.themes, theme] }))
    return theme.id
  },

  duplicateTheme: (id) => {
    const source = get().themes.find((t) => t.id === id) ?? DEFAULT_THEMES[0]
    const copy = { ...structuredClone(source), id: uuidv4(), name: t('{name} (bản sao)', { name: source.name }) } // keeps folderId
    set((s) => ({ themes: [...s.themes, copy] }))
    return copy.id
  },

  updateTheme: (id, updates) => set((s) => ({ themes: s.themes.map((t) => (t.id === id ? { ...t, ...updates } : t)) })),

  moveThemes: (ids, folderId) =>
    set((s) => ({ themes: s.themes.map((t) => (ids.includes(t.id) ? { ...t, folderId: folderId ?? undefined } : t)) })),

  addThemeFolder: (name) => {
    const folder = { id: uuidv4(), name: uniqueName(name.trim() || t('Thư mục mới'), get().themeFolders.map((f) => f.name)) }
    set((s) => ({ themeFolders: [...s.themeFolders, folder] }))
    return folder.id
  },

  renameThemeFolder: (id, name) =>
    set((s) => ({ themeFolders: s.themeFolders.map((f) => (f.id === id ? { ...f, name: name.trim() || f.name } : f)) })),

  // Themes are never deleted with their folder: they move to "Chưa phân loại".
  deleteThemeFolder: (id) =>
    set((s) => ({
      themeFolders: s.themeFolders.filter((f) => f.id !== id),
      themes: s.themes.map((t) => (t.folderId === id ? { ...t, folderId: undefined } : t))
    })),

  // Slides linked to the deleted theme keep its current look (unlinked, style baked in): nothing on screen changes.
  deleteTheme: (id) => {
    const reason = themeDeleteBlock(id, get().settings)
    if (reason) return reason
    set((s) => ({
      themes: s.themes.filter((t) => t.id !== id),
      presentations: s.presentations.map((p) =>
        p.slides.some((sl) => sl.themeId === id)
          ? { ...p, slides: p.slides.map((sl) => (sl.themeId === id ? detachTheme(sl, s.themes) : sl)) }
          : p
      )
    }))
    return null
  },

  addMedia: (items) => set((s) => ({ media: [...s.media, ...items.map((m) => ({ ...m, id: uuidv4() }))] })),

  updateMedia: (id, updates) => set((s) => ({ media: s.media.map((m) => (m.id === id ? { ...m, ...updates } : m)) })),

  replaceMediaFile: (id, path, originalPath) => {
    const item = get().media.find((m) => m.id === id)
    if (!item || item.path === path) return
    const next = swapVideoUrl(get().presentations, get().themes, mediaUrl(item.path), mediaUrl(path))
    const lib = get().libraryShow && swapVideoUrl([get().libraryShow!], [], mediaUrl(item.path), mediaUrl(path)).presentations[0]
    set((s) => ({
      ...next,
      ...(lib ? { libraryShow: lib } : {}),
      media: s.media.map((m) => (m.id === id ? { ...m, path, originalPath, perf: undefined } : m)) // perf is measured again for the new file
    }))
  },

  removeMedia: (id) => {
    // Playlists forget the track; the queue index follows (setAudioPlaylistItems).
    get().audioPlaylists.filter((p) => p.items.includes(id)).forEach((p) => get().setAudioPlaylistItems(p.id, p.items.filter((x) => x !== id)))
    set((s) => ({
      media: s.media.filter((m) => m.id !== id),
      liveMediaId: s.liveMediaId === id ? null : s.liveMediaId,
      liveAudioId: s.liveAudioId === id ? null : s.liveAudioId,
      ...(s.liveAudioId === id ? { audioQueue: null } : {}),
      ...(s.liveMediaId === id ? { logoOn: false } : {}),
      ...(s.settings.logoMediaId === id ? { settings: { ...s.settings, logoMediaId: '' } } : {})
    }))
  },

  addProp: (prop) => set((s) => ({ props: [...s.props, { ...prop, id: uuidv4() }] })),

  updateProp: (id, updates) => set((s) => ({ props: s.props.map((p) => (p.id === id ? { ...p, ...updates } : p)) })),

  deleteProp: (id) =>
    set((s) => ({ props: s.props.filter((p) => p.id !== id), activePropIds: s.activePropIds.filter((p) => p !== id) }))
})

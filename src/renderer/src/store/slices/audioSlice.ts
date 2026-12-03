import { v4 as uuidv4 } from 'uuid'
import { nextTrack, prevTrack, reindex, resolveTrack } from '../../helpers/audioQueue'
import type { AudioPlaylist } from '../../types'
import type { SliceCreator } from '../types'

export interface AudioPos {
  playlistId: string
  index: number // position in the playlist's items (not among the playable ones)
}

// Audio playlists + the one shared player's queue. `liveAudioId` (liveSlice) stays the single source of
// "what plays"; the queue only decides what comes next. A cue / bin click clears the queue, not the resume point.
export interface AudioSlice {
  audioPlaylists: AudioPlaylist[] // document (undoable, saved)
  audioQueue: AudioPos | null // active playlist playback
  audioResume: AudioPos | null // where ▶ continues after a stop or an interrupting cue
  audioRestart: number // bumped on every queue start so the same track can restart

  createAudioPlaylist: (name?: string, items?: string[]) => string
  renameAudioPlaylist: (id: string, name: string) => void
  deleteAudioPlaylist: (id: string) => void
  setAudioPlaylistItems: (id: string, items: string[]) => void
  addToAudioPlaylist: (id: string, mediaIds: string[], at?: number) => void
  playAudioPlaylist: (id: string, index: number) => boolean
  stepAudio: (dir: 1 | -1, elapsed?: number, auto?: boolean) => void
  resumeAudio: (fallbackPlaylistId?: string) => void
}

export const createAudioSlice: SliceCreator<AudioSlice> = (set, get) => ({
  audioPlaylists: [],
  audioQueue: null,
  audioResume: null,
  audioRestart: 0,

  createAudioPlaylist: (name, items = []) => {
    const id = uuidv4()
    set((s) => ({ audioPlaylists: [...s.audioPlaylists, { id, name: name ?? `Playlist ${s.audioPlaylists.length + 1}`, items }] }))
    return id
  },

  renameAudioPlaylist: (id, name) => set((s) => ({ audioPlaylists: s.audioPlaylists.map((p) => (p.id === id ? { ...p, name } : p)) })),

  deleteAudioPlaylist: (id) =>
    set((s) => ({
      audioPlaylists: s.audioPlaylists.filter((p) => p.id !== id),
      audioResume: s.audioResume?.playlistId === id ? null : s.audioResume,
      // Deleting the playlist that is playing stops it.
      ...(s.audioQueue?.playlistId === id ? { audioQueue: null, liveAudioId: null } : {})
    })),

  setAudioPlaylistItems: (id, items) =>
    set((s) => {
      const old = s.audioPlaylists.find((p) => p.id === id)
      if (!old) return {}
      const fix = (pos: AudioPos | null) => (pos?.playlistId === id ? { ...pos, index: reindex(old.items, items, pos.index) } : pos)
      return { audioPlaylists: s.audioPlaylists.map((p) => (p.id === id ? { ...p, items } : p)), audioQueue: fix(s.audioQueue), audioResume: fix(s.audioResume) }
    }),

  // Only audio items of the media bin; `at` = insertion position (default: end).
  addToAudioPlaylist: (id, mediaIds, at) => {
    const s = get()
    const pl = s.audioPlaylists.find((p) => p.id === id)
    if (!pl) return
    const ids = mediaIds.filter((m) => s.media.some((x) => x.id === m && x.type === 'audio'))
    const pos = at ?? pl.items.length
    s.setAudioPlaylistItems(id, [...pl.items.slice(0, pos), ...ids, ...pl.items.slice(pos)])
  },

  playAudioPlaylist: (id, index) => {
    const s = get()
    const pl = s.audioPlaylists.find((p) => p.id === id)
    const i = pl ? resolveTrack(pl.items, s.media, index) : null
    if (!pl || i === null) return false
    const pos = { playlistId: id, index: i }
    set({ audioQueue: pos, audioResume: pos, liveAudioId: pl.items[i], audioRestart: s.audioRestart + 1 })
    return true
  },

  // Next / previous track of the queue (or of the resume point when stopped). Past the end: stop and rewind.
  stepAudio: (dir, elapsed = 0, auto = false) => {
    const s = get()
    const pos = s.audioQueue ?? s.audioResume
    const pl = pos && s.audioPlaylists.find((p) => p.id === pos.playlistId)
    if (!pos || !pl) return
    const i = dir === 1 ? nextTrack(pl.items, s.media, pos.index, s.settings.audioRepeat, auto) : prevTrack(pl.items, s.media, pos.index, elapsed)
    if (i !== null) return void s.playAudioPlaylist(pl.id, i)
    const first = resolveTrack(pl.items, s.media, 0)
    set({ liveAudioId: null, audioQueue: null, audioResume: first === null ? null : { playlistId: pl.id, index: first } })
  },

  resumeAudio: (fallbackPlaylistId) => {
    const s = get()
    const pos = s.audioResume && s.audioPlaylists.some((p) => p.id === s.audioResume!.playlistId) ? s.audioResume : fallbackPlaylistId ? { playlistId: fallbackPlaylistId, index: 0 } : null
    if (pos) s.playAudioPlaylist(pos.playlistId, pos.index)
  }
})

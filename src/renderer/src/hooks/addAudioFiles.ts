import { mediaTypeOf } from '../helpers/dnd'
import { useStore } from '../store'
import { commitStep } from '../store/history'

// New audio files (picker or Finder drop) → media bin + playlist (a fresh one when none is given). Returns how many were added.
export function addAudioFiles(files: { name: string; path: string }[], playlistId: string | null, at?: number): number {
  const st = useStore.getState()
  const ok = files.filter((f) => mediaTypeOf(f.path) === 'audio').map((f) => ({ name: f.name.replace(/\.[^.]+$/, ''), path: f.path, type: 'audio' as const }))
  if (!ok.length) return 0
  commitStep()
  st.addMedia(ok)
  const ids = useStore.getState().media.slice(-ok.length).map((m) => m.id)
  st.addToAudioPlaylist(playlistId ?? st.createAudioPlaylist(), ids, at)
  return ok.length
}

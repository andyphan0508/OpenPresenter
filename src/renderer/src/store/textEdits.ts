import { replaceInPresentations, replaceInSongs, type FindHit } from '../helpers/findReplace'
import { commitStep } from './history'
import { useStore } from './index'

// Find & replace across services and/or the song library as ONE store update (one undo step).
export function applyReplace(hits: FindHit[], replacement: string): void {
  if (!hits.length) return
  commitStep()
  useStore.setState((s) => ({
    presentations: replaceInPresentations(s.presentations, hits, replacement),
    songs: replaceInSongs(s.songs, hits, replacement)
  }))
  commitStep()
  useStore.getState().showToast(`Đã thay ${hits.length} chỗ`, true)
}

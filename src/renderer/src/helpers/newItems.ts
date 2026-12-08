import { NEW_SONG_TEMPLATE } from '../constants/songSyntax'
import { useStore } from '../store'
import { nextSunday, serviceName } from './serviceDates'

// New song from the template, opened in the editor.
export function newSong(): void {
  const s = useStore.getState()
  s.selectSong(s.importSongMarkdown(NEW_SONG_TEMPLATE))
  s.setLeftTab('library')
  s.setMode('edit')
}

// New service named after the coming Sunday (rename it from the outline).
export function newService(): void {
  const s = useStore.getState()
  s.createPresentation(serviceName(nextSunday(new Date())))
  s.setLeftTab('service')
}

// Quick search (toolbar "Tìm"): open the song library and focus its search box.
export function focusSongSearch(): void {
  useStore.getState().setLeftTab('library')
  setTimeout(() => document.querySelector<HTMLInputElement>('input[aria-label="Tìm bài hát"]')?.focus(), 0)
}

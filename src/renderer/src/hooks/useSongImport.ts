import { FILTERS, openTextFiles } from '../api/files'
import { openLyricsToMarkdown } from '../helpers/openLyrics'
import { findDuplicate } from '../helpers/songDuplicates'
import { songFieldsFromMarkdown } from '../helpers/songFactory'
import { useStore } from '../store'
import { t } from '../i18n'

// File → library imports (skipping songs already in the library). Returns how many songs were added.
export function useSongImport() {
  const selectSong = useStore((s) => s.selectSong)

  const run = async (filters: typeof FILTERS.openLyrics, toMarkdown: (content: string) => string) => {
    const files = await openTextFiles(filters, true)
    const failed: string[] = []
    let lastId: string | null = null
    let skipped = 0
    let added = 0
    for (const f of files) {
      try {
        const fields = songFieldsFromMarkdown(toMarkdown(f.content))
        const { songs, addSong } = useStore.getState()
        if (findDuplicate(songs, fields)) skipped++
        else {
          lastId = addSong(fields)
          added++
        }
      } catch {
        failed.push(f.name)
      }
    }
    if (lastId) selectSong(lastId)
    if (failed.length) alert(t('Không đọc được: {files}', { files: failed.join(', ') }))
    if (skipped) useStore.getState().showToast(t('Bỏ qua {n} bài đã có trong thư viện', { n: skipped }))
    return added
  }

  return {
    importOpenLyrics: () => run(FILTERS.openLyrics, openLyricsToMarkdown),
    importMarkdown: () => run(FILTERS.songMarkdown, (md) => md)
  }
}

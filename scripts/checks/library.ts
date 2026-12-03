// Library helpers: duplicate detection, cached search, theme-delete safety.
import assert from 'node:assert/strict'
import { findDuplicate } from '../../src/renderer/src/helpers/songDuplicates'
import { songFieldsFromMarkdown } from '../../src/renderer/src/helpers/songFactory'
import { songMatches } from '../../src/renderer/src/helpers/songSearch'
import { DEFAULT_APP_SETTINGS } from '../../src/renderer/src/constants/defaults'
import { useStore } from '../../src/renderer/src/store'
import type { Song, Theme } from '../../src/renderer/src/types'

const mk = (md: string) => songFieldsFromMarkdown(md) as unknown as Song

export function checkLibrary(): void {
  const a = mk('# Thánh Ca 1\n[verse]\nChúa là tình yêu')
  const songs = [{ ...a, songbooks: [{ book: 'Thánh Ca', number: '1' }] }] as Song[]
  assert.ok(findDuplicate(songs, { title: 'THANH CA 1', songbooks: [] }))
  assert.ok(findDuplicate(songs, { title: 'thanh ca 1', songbooks: [{ book: 'Thánh Ca', number: '1' }] }))
  assert.ok(!findDuplicate(songs, { title: 'Thánh Ca 2', songbooks: [{ book: 'Thánh Ca', number: '2' }] }))
  const same = [{ ...a, title: 'Chúa là tình yêu', songbooks: [{ book: 'Thánh Ca', number: '1' }] }] as Song[]
  assert.ok(!findDuplicate(same, { title: 'chua la tinh yeu', songbooks: [{ book: 'Thánh Ca', number: '2' }] }))

  // Cached haystack: repeated calls agree with fresh-object results
  const s = songs[0]
  for (const q of ['chua la', 'tc 1', 'thanh ca', 'xyz', '']) {
    assert.equal(songMatches(s, q), songMatches(s, q))
    assert.equal(songMatches(s, q), songMatches({ ...s }, q))
  }
  assert.ok(songMatches(s, 'tinh yeu') && !songMatches(s, 'tc 9'))

  // A theme that is the song/Bible default cannot be deleted (see checks/themes.ts); once unset it can
  const custom = { ...useStore.getState().themes[0], id: 'custom-x' } as Theme
  useStore.setState((st) => ({
    themes: [...st.themes, custom],
    settings: { ...st.settings, songThemeId: 'custom-x', bibleThemeId: 'custom-x' }
  }))
  assert.ok(useStore.getState().deleteTheme('custom-x'))
  useStore.getState().updateSettings({ songThemeId: DEFAULT_APP_SETTINGS.songThemeId, bibleThemeId: DEFAULT_APP_SETTINGS.bibleThemeId })
  assert.equal(useStore.getState().deleteTheme('custom-x'), null)
  const st = useStore.getState()
  assert.ok(!st.themes.some((t) => t.id === 'custom-x'))
  console.log('check: library ok')
}

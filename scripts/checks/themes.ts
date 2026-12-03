// Themes: create / folders / move / safe delete / legacy data.
import assert from 'node:assert/strict'
import { DEFAULT_THEMES } from '../../src/renderer/src/constants/defaults'
import { filterThemes, groupThemes, themeDeleteBlock, uniqueName } from '../../src/renderer/src/helpers/themeFolders'
import { useStore } from '../../src/renderer/src/store'

export function checkThemes(): void {
  const st = () => useStore.getState()
  const theme = (id: string) => st().themes.find((t) => t.id === id)

  // Legacy state: no folders / folderId at all behaves as uncategorized.
  assert.deepEqual(st().themeFolders, [])
  assert.ok(DEFAULT_THEMES.every((t) => t.folderId === undefined))
  assert.equal(filterThemes(st().themes, null, '').length, st().themes.length)

  // createTheme: copy of the first default look, unique name, optional folder.
  const f = st().addThemeFolder('Lễ Giáng sinh')
  const a = st().createTheme()
  const b = st().createTheme(f)
  assert.equal(theme(a)!.name, 'Theme mới')
  assert.equal(theme(b)!.name, 'Theme mới 2')
  assert.equal(theme(b)!.folderId, f)
  assert.deepEqual(theme(a)!.text, DEFAULT_THEMES[0].text)
  assert.equal(uniqueName('X', ['X', 'X 2']), 'X 3')
  assert.equal(st().themeFolders[0].name, 'Lễ Giáng sinh')
  assert.equal(st().themes.length, DEFAULT_THEMES.length + 2)

  // duplicate keeps the folder.
  const c = st().duplicateTheme(b)
  assert.equal(theme(c)!.folderId, f)

  // move + filters (diacritics-insensitive search).
  st().moveThemes([a], f)
  assert.equal(theme(a)!.folderId, f)
  st().moveThemes([a], null)
  assert.equal(theme(a)!.folderId, undefined)
  assert.equal(filterThemes(st().themes, f, '').length, 2)
  assert.equal(filterThemes(st().themes, 'all', 'THEME MOI').length, 3)
  assert.equal(filterThemes(st().themes, null, 'giang').length, 0)
  const groups = groupThemes(st().themes, st().themeFolders)
  assert.equal(groups[0].label, 'Lễ Giáng sinh')
  assert.equal(groups.at(-1)!.label, 'Chưa phân loại')

  // rename folder; deleting a folder moves its themes to uncategorized, never deletes them.
  st().renameThemeFolder(f, 'Giáng sinh')
  assert.equal(st().themeFolders[0].name, 'Giáng sinh')
  const before = st().themes.length
  st().deleteThemeFolder(f)
  assert.equal(st().themeFolders.length, 0)
  assert.equal(st().themes.length, before)
  assert.ok(st().themes.every((t) => !t.folderId))

  // Deleting a theme: built-in and current defaults are refused with a reason.
  assert.ok(st().deleteTheme(DEFAULT_THEMES[0].id))
  st().updateSettings({ songThemeId: b })
  assert.match(st().deleteTheme(b)!, /bài hát/)
  assert.ok(theme(b))
  st().updateSettings({ songThemeId: DEFAULT_THEMES[0].id, bibleThemeId: c })
  assert.match(themeDeleteBlock(c, st().settings)!, /Kinh Thánh/)
  st().updateSettings({ bibleThemeId: DEFAULT_THEMES[1].id })

  // Slides linked to a deleted theme keep their look but are unlinked.
  const presId = st().createPresentation('Xóa theme')
  st().addSlideGroup(presId, 'Nhóm', 'custom', [{ content: 'x' }], '')
  const [slide] = st().presentations.find((p) => p.id === presId)!.slides
  st().updateTheme(b, { background: { type: 'color', value: '#123456' } })
  st().setGroupTheme(presId, slide.group!.id, b)
  assert.equal(st().deleteTheme(b), null)
  assert.equal(theme(b), undefined)
  const after = st().presentations.find((p) => p.id === presId)!.slides[0]
  assert.equal(after.themeId, undefined)
  assert.deepEqual(after.background, { type: 'color', value: '#123456' })
}

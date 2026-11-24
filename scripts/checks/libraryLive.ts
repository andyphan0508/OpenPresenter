// Library song projected from its preview: snapshot live state, stepping, undo, clear, persistence.
import assert from 'node:assert/strict'
import { LIBRARY_LIVE_ID, songPreviewSlides } from '../../src/renderer/src/helpers/libraryShow'
import { liveSlideOf, livePresentation } from '../../src/renderer/src/hooks/useSelectors'
import { useStore } from '../../src/renderer/src/store'
import { commitStep, resetHistory, undo } from '../../src/renderer/src/store/history'
import { snapshot } from '../../src/renderer/src/store/persistence'

export function checkLibraryLive(): void {
  const st = () => useStore.getState()
  resetHistory()
  const presId = st().createPresentation('Thư viện live')
  st().addSlideGroup(presId, 'Bài dịch vụ', 'song', [{ content: 'x1' }, { content: 'x2' }], st().themes[0].id)
  const svc = st().presentations.find((p) => p.id === presId)!.slides
  const songId = st().importSongMarkdown('# Bài thử\n[Verse 1]\nA\n[Chorus]\nB\n[Verse 2]\nC')
  const song = st().songs.find((s) => s.id === songId)!
  const themeId = st().settings.songThemeId
  const slides = songPreviewSlides(song, themeId, true)
  assert.ok(slides.length >= 3)
  assert.deepEqual(slides.map((s) => s.id), songPreviewSlides(song, themeId, true).map((s) => s.id)) // stable ids
  assert.ok(slides.some((s) => s.hotKey)) // chorus hot key

  const cur = { p: st().currentPresentationId, s: st().currentSlideId }
  st().goLiveLibrary(song, slides, slides[0].id)
  assert.equal(st().livePresentationId, LIBRARY_LIVE_ID)
  assert.equal(liveSlideOf(st())?.id, slides[0].id)
  assert.equal(livePresentation(st())?.id, LIBRARY_LIVE_ID)
  assert.equal(st().presentations.some((p) => p.id === LIBRARY_LIVE_ID), false)
  assert.deepEqual({ p: st().currentPresentationId, s: st().currentSlideId }, cur)

  // stepping stays inside the song
  for (let i = 1; i < slides.length; i++) {
    st().goNext()
    assert.equal(st().liveSlideId, slides[i].id)
  }
  st().goNext()
  assert.equal(st().liveSlideId, slides[slides.length - 1].id) // stops at the end
  for (let i = 0; i < slides.length + 2; i++) st().goPrev()
  assert.equal(st().liveSlideId, slides[0].id) // stops at the start

  // undo keeps the library slide live
  commitStep()
  st().renamePresentation(presId, 'Đổi tên')
  st().addSlideGroup(presId, 'Thêm', 'song', [{ content: 'y' }], st().themes[0].id)
  undo()
  assert.equal(liveSlideOf(st())?.id, slides[0].id)

  // not persisted
  assert.ok(!('libraryShow' in snapshot(st())))

  // service slide / clear drop the snapshot
  st().goLive(svc[0].id)
  assert.equal(st().libraryShow, null)
  st().goLiveLibrary(song, slides, slides[1].id)
  st().clear('all')
  assert.equal(st().libraryShow, null)
  assert.equal(st().liveSlideId, null)
  resetHistory()
  console.log('check: library live ok')
}

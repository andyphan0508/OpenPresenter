// Bulk edits, find & replace, reflow. Pure helpers + the store, no UI.
import assert from 'node:assert/strict'
import { withBackground, withLabel, withTheme, withTransition } from '../../src/renderer/src/helpers/bulkEdit'
import { findAll, findRanges, replaceInSongs, replaceRanges } from '../../src/renderer/src/helpers/findReplace'
import { parseReflow, reflowSlides, slidesToReflow } from '../../src/renderer/src/helpers/reflow'
import { createBlankSlide } from '../../src/renderer/src/helpers/slideFactory'
import { songFieldsFromMarkdown } from '../../src/renderer/src/helpers/songFactory'
import { useStore } from '../../src/renderer/src/store'
import { resetHistory, undo } from '../../src/renderer/src/store/history'
import { applyReplace } from '../../src/renderer/src/store/textEdits'
import type { Slide, Song } from '../../src/renderer/src/types'

const slide = (content: string, extra: Partial<Slide> = {}): Slide => {
  const s = createBlankSlide()
  s.textBlocks[0].content = content
  return { ...s, ...extra }
}

export function checkEditing(): void {
  // ── Bulk transforms
  const themes = useStore.getState().themes
  const themed = slide('A', { themeId: themes[0].id })
  assert.equal(withTheme(null, themes)(themed).themeId, undefined) // "Không theme" detaches…
  assert.deepEqual(withTheme(null, themes)(themed).background, themes[0].background) // …keeping the look
  assert.equal(withTransition('zoom')(themed).transition, 'zoom')
  const bg = withBackground({ type: 'color', value: '#123456' }, themes)(themed)
  assert.equal(bg.themeId, undefined) // a theme would override the new background
  assert.deepEqual(bg.background, { type: 'color', value: '#123456' })
  assert.equal(withLabel('ĐK')(themed).sectionType, 'chorus')
  assert.equal(withLabel('Câu 2')(themed).sectionType, 'verse')
  assert.equal(withLabel('  ')(themed).label, undefined)

  // ── Find: accents, case, whole word; indexes point into the original text
  const opts = { ignoreAccents: false, matchCase: false, wholeWord: false }
  const t = 'Chúa Jêsus yêu tôi. Đức Chúa Trời'
  assert.deepEqual(findRanges(t, 'chúa', opts), [[0, 4], [24, 28]])
  assert.deepEqual(findRanges(t, 'chua', opts), []) // accents matter by default
  assert.deepEqual(findRanges(t, 'chua', { ...opts, ignoreAccents: true }), [[0, 4], [24, 28]])
  assert.deepEqual(findRanges(t, 'duc', { ...opts, ignoreAccents: true }), [[20, 23]]) // đ = d
  assert.deepEqual(findRanges(t, 'Chúa', { ...opts, matchCase: true }), [[0, 4], [24, 28]])
  assert.deepEqual(findRanges(t, 'chúa', { ...opts, matchCase: true }), [])
  assert.deepEqual(findRanges('yêu yêuthương', 'yêu', { ...opts, wholeWord: true }), [[0, 3]])
  // Decomposed input (NFD from some sources) is matched after NFC normalization by findAll
  assert.equal(replaceRanges(t, findRanges(t, 'chúa', opts), 'Chúa Giê-xu'), 'Chúa Giê-xu Jêsus yêu tôi. Đức Chúa Giê-xu Trời')

  // ── Find & replace in the store: service slides and songs are separate scopes; one undo step
  resetHistory()
  const store = useStore.getState()
  const presId = store.createPresentation('Tìm thay')
  store.addSlideGroup(presId, 'Bài A', 'song', [{ content: 'Jêsus yêu tôi', label: 'Câu 1' }, { content: 'Ôi Jêsus', label: 'ĐK' }], themes[0].id)
  const songId = store.importSongMarkdown('# Bài A\n[Verse 1]\nJêsus yêu tôi\n[Chorus]\nÔi Jêsus')
  const data = () => ({ ...useStore.getState(), currentPresentationId: presId })
  const serviceHits = findAll('service', 'Jêsus', opts, data())
  assert.equal(serviceHits.length, 2)
  assert.ok(findAll('songs', 'Jêsus', opts, data()).every((h) => h.target.kind === 'song'))
  applyReplace(serviceHits.slice(0, 1), 'Giê-xu') // only the ticked hit
  const texts = () => useStore.getState().presentations.find((p) => p.id === presId)!.slides.map((s) => s.textBlocks[0].content)
  assert.deepEqual(texts(), ['Giê-xu yêu tôi', 'Ôi Jêsus'])
  assert.ok(useStore.getState().songs.find((s) => s.id === songId)!.rawMarkdown.includes('Jêsus yêu tôi')) // library untouched
  undo()
  assert.deepEqual(texts(), ['Jêsus yêu tôi', 'Ôi Jêsus'])
  useStore.getState().dismissToast()

  // Songs: markdown is rewritten and slides rebuilt from it
  const song = { ...songFieldsFromMarkdown('# X\n[Verse 1]\nJêsus yêu tôi'), id: 's', createdAt: '', updatedAt: '' } as Song
  const [edited] = replaceInSongs([song], findAll('songs', 'Jêsus', opts, { presentations: [], songs: [song], currentPresentationId: null }), 'Chúa')
  assert.equal(edited.slides[0].content, 'Chúa yêu tôi')
  // Section headers and metadata are not touched: only the lyric line matches
  const withHeaders = { ...songFieldsFromMarkdown('# Chorus\n## Order: Chorus\n[Chorus]\nChorus line'), id: 'h', createdAt: '', updatedAt: '' } as Song
  const hh = findAll('songs', 'Chorus', opts, { presentations: [], songs: [withHeaders], currentPresentationId: null })
  assert.equal(hh.length, 1)
  assert.equal(hh[0].text.slice(hh[0].start, hh[0].start + 11), 'Chorus line')
  assert.ok(edited.rawMarkdown.includes('Chúa yêu tôi'))

  // ── Reflow: text round trip, labels, translation; unchanged slides keep their ids
  const a = slide('Dòng 1\nDòng 2', { label: 'Câu 1', notes: 'ghi chú' })
  const b = slide('Điệp khúc', { label: 'ĐK', translation: 'Chorus' })
  const c = slide('Câu hai', { label: 'Câu 2' })
  const text = slidesToReflow([a, b, c])
  assert.equal(text, '[Câu 1]\nDòng 1\nDòng 2\n\n[ĐK]\nĐiệp khúc\n---\nChorus\n\n[Câu 2]\nCâu hai')
  assert.deepEqual(parseReflow(text)[1], { label: 'ĐK', content: 'Điệp khúc', translation: 'Chorus' })
  const make = (g: { content: string; label?: string }) => slide(g.content, { label: g.label })
  assert.deepEqual(reflowSlides([a, b, c], text, make).map((s) => s.id), [a.id, b.id, c.id]) // no-op keeps everything
  // Insert a slide before the chorus and edit verse 2: a and b keep ids, c is reused (edited), new one created
  const next = reflowSlides([a, b, c], '[Câu 1]\nDòng 1\nDòng 2\n\nMới chèn\n\n[ĐK]\nĐiệp khúc\n---\nChorus\n\n[Câu 2]\nCâu hai sửa', make)
  assert.deepEqual(next.map((s) => s.textBlocks[0].content), ['Dòng 1\nDòng 2', 'Mới chèn', 'Điệp khúc', 'Câu hai sửa'])
  assert.equal(next[0].id, a.id)
  assert.equal(next[0].notes, 'ghi chú')
  assert.equal(next[2].id, b.id)
  assert.equal(next[3].id, c.id) // edited in place, not recreated
  assert.ok(![a.id, b.id, c.id].includes(next[1].id))
  // Deleting a block drops that slide; relabeling recolors it
  const fewer = reflowSlides([a, b, c], '[Câu 1]\nDòng 1\nDòng 2\n\n[ĐK]\nCâu hai', make)
  assert.deepEqual(fewer.map((s) => s.id), [a.id, b.id])
  assert.equal(fewer[1].textBlocks[0].content, 'Câu hai')
  assert.equal(reflowSlides([c], '[ĐK]\nCâu hai', make)[0].sectionType, 'chorus')
  // Trailing blank lines in stored content (seen in real data) must not swallow the next slide's label
  const padded = slide('Câu một\n\n', { label: 'Verse 1' })
  const roundTrip = slidesToReflow([padded, b])
  assert.deepEqual(parseReflow(roundTrip).map((x) => x.label), ['Verse 1', 'ĐK'])
  assert.deepEqual(reflowSlides([padded, b], roundTrip, make).map((s) => s.id), [padded.id, b.id])
  assert.deepEqual(parseReflow('A\n\n\n\n[ĐK]\nB').map((x) => x.label), [undefined, 'ĐK'])

  resetHistory()
  console.log('check: editing ok')
}

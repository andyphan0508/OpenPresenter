// ProPresenter 6 slide hot keys (a–z) and number jump order.
import assert from 'node:assert/strict'
import { hotKeyTarget, labelHotKeys, toHotKey, withHotKey } from '../../src/renderer/src/helpers/hotKeys'
import { visibleSlides } from '../../src/renderer/src/helpers/serviceItems'
import { createBlankSlide } from '../../src/renderer/src/helpers/slideFactory'
import { sectionTypeOf } from '../../src/renderer/src/helpers/songMarkdown'
import { useStore } from '../../src/renderer/src/store'
import type { Slide, SlideGroup } from '../../src/renderer/src/types'

const group = (title: string): SlideGroup => ({ id: title, title, kind: 'song' })
const slide = (g: SlideGroup, extra: Partial<Slide> = {}): Slide => ({ ...createBlankSlide(), group: g, ...extra })

export function checkHotKeys(): void {
  assert.equal(toHotKey(' C '), 'c')
  assert.equal(toHotKey('Đ'), 'd') // Vietnamese letters fold to their base key
  assert.equal(toHotKey('ă'), 'a')
  assert.equal(toHotKey('1'), undefined)
  assert.equal(toHotKey(''), undefined)

  // Two songs, each with its own "c" for the chorus
  const A = group('Bài A')
  const B = group('Bài B')
  const [a1, a2, b1, b2] = [slide(A), slide(A), slide(B), slide(B)]
  let slides = [a1, a2, b1, b2]
  slides = withHotKey(slides, a2.id, 'c')
  slides = withHotKey(slides, b2.id, 'c') // other song: both keep "c"
  assert.deepEqual(slides.map((s) => s.hotKey), [undefined, 'c', undefined, 'c'])
  slides = withHotKey(slides, a1.id, 'c') // same song: the letter moves
  assert.deepEqual(slides.map((s) => s.hotKey), ['c', undefined, undefined, 'c'])
  slides = withHotKey(slides, a1.id, undefined)
  assert.equal(slides[0].hotKey, undefined)

  // A press goes to the key inside the song on screen, else the first one in the service
  slides = withHotKey(withHotKey(slides, a2.id, 'c'), b1.id, 'v')
  assert.equal(hotKeyTarget(slides, 'c', b1.id)?.id, b2.id) // live in song B → B's chorus
  assert.equal(hotKeyTarget(slides, 'c', a1.id)?.id, a2.id)
  assert.equal(hotKeyTarget(slides, 'v', a1.id)?.id, b1.id) // not in song A → anywhere
  assert.equal(hotKeyTarget(slides, 'c', null)?.id, a2.id)
  assert.equal(hotKeyTarget(slides, 'x', a1.id), undefined)

  // Number jump uses tile numbers: whole service when contiguous, only the shown song otherwise
  assert.deepEqual(visibleSlides(slides, true, b1.id).map((s) => s.id), [a1.id, a2.id, b1.id, b2.id])
  assert.deepEqual(visibleSlides(slides, false, b1.id).map((s) => s.id), [b1.id, b2.id]) // "2 Enter" → b2

  // ── Keys from labels: ĐK → c (every repeat), Cầu nối → b, Kết → e; verses none; hand-set keys win
  const S = group('Bài C')
  const lab = (label: string, extra: Partial<Slide> = {}) => slide(S, { label, sectionType: sectionTypeOf(label), ...extra })
  const song = [lab('Câu 1'), lab('ĐK'), lab('Câu 2'), lab('ĐK'), lab('Cầu nối'), lab('ĐK'), lab('Kết thúc')]
  assert.deepEqual(labelHotKeys(song).map((x) => x.hotKey ?? '-').join(''), '-c-cbce')
  // a chorus split over two slides: only its first slide gets the key
  assert.deepEqual(labelHotKeys([lab('ĐK'), lab('ĐK'), lab('Câu 2')]).map((x) => x.hotKey ?? '-').join(''), 'c--')
  // "c" set by hand on a verse keeps it; the chorus then gets nothing rather than stealing it
  assert.deepEqual(labelHotKeys([lab('Câu 1', { hotKey: 'c' }), lab('ĐK')]).map((x) => x.hotKey ?? '-').join(''), 'c-')
  assert.deepEqual(labelHotKeys(labelHotKeys(song)), labelHotKeys(song)) // running it again changes nothing

  // c goes to the NEXT chorus after the live slide (then → continues with the following verse)
  const keyed = labelHotKeys(song)
  assert.equal(hotKeyTarget(keyed, 'c', keyed[2].id)?.id, keyed[3].id) // live on Câu 2 → 2nd ĐK
  assert.equal(hotKeyTarget(keyed, 'c', keyed[4].id)?.id, keyed[5].id) // live on Cầu nối → 3rd ĐK
  assert.equal(hotKeyTarget(keyed, 'c', keyed[6].id)?.id, keyed[1].id) // after the last one → wraps to the 1st
  assert.equal(hotKeyTarget(keyed, 'b', keyed[0].id)?.id, keyed[4].id)

  // Adding a song to a service applies them (setting on by default), and not when switched off
  const st = useStore.getState()
  const presId = st.createPresentation('Phím theo nhãn')
  const items = [{ content: 'v1', label: 'Câu 1', sectionType: 'verse' as const }, { content: 'dk', label: 'ĐK', sectionType: 'chorus' as const }]
  st.addSlideGroup(presId, 'Có phím', 'song', items, st.themes[0].id)
  useStore.setState({ settings: { ...useStore.getState().settings, autoHotKeys: false } })
  useStore.getState().addSlideGroup(presId, 'Không phím', 'song', items, st.themes[0].id)
  useStore.setState({ settings: { ...useStore.getState().settings, autoHotKeys: true } })
  const keysOf = () => useStore.getState().presentations.find((p) => p.id === presId)!.slides.map((x) => x.hotKey ?? '-').join('')
  assert.equal(keysOf(), '-c--')
  // …and the item-header button adds them to an existing item
  const item2 = useStore.getState().presentations.find((p) => p.id === presId)!.slides[2].group!.id
  assert.equal(useStore.getState().labelItemHotKeys(presId, item2), 1)
  assert.equal(keysOf(), '-c-c')
  assert.equal(useStore.getState().labelItemHotKeys(presId, item2), 0)
  useStore.getState().deletePresentation(presId)
  console.log('check: hotkeys ok')
}

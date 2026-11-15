// ProPresenter 6 slide hot keys (a–z) and number jump order.
import assert from 'node:assert/strict'
import { hotKeyTarget, toHotKey, withHotKey } from '../../src/renderer/src/helpers/hotKeys'
import { visibleSlides } from '../../src/renderer/src/helpers/serviceItems'
import { createBlankSlide } from '../../src/renderer/src/helpers/slideFactory'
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
  console.log('check: hotkeys ok')
}

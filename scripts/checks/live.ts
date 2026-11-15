// Going live: the live slide belongs to its own service, whatever service the operator has open.
import assert from 'node:assert/strict'
import { livePresentation, liveSlideOf } from '../../src/renderer/src/hooks/useSelectors'
import { useStore } from '../../src/renderer/src/store'

export function checkLive(): void {
  const st = () => useStore.getState()
  const theme = st().themes[0].id
  const a = st().createPresentation('Buổi A')
  st().addSlideGroup(a, 'Bài A', 'song', [{ content: 'a1' }, { content: 'a2' }, { content: 'a3' }], theme)
  const b = st().createPresentation('Buổi B')
  st().addSlideGroup(b, 'Bài B', 'song', [{ content: 'b1' }, { content: 'b2' }], theme)
  const slidesOf = (id: string) => st().presentations.find((p) => p.id === id)!.slides
  const [a1, a2, a3] = slidesOf(a)
  const [b1] = slidesOf(b)
  const text = () => liveSlideOf(st())?.textBlocks[0].content ?? null

  st().setCurrentPresentation(a)
  st().goLive(a2.id)
  assert.equal(text(), 'a2')
  assert.equal(st().currentSlideId, a2.id)

  // Opening service B to prepare it must not blank the screen (was: live slide looked up in the open service)
  st().setCurrentPresentation(b)
  assert.equal(text(), 'a2')
  assert.equal(livePresentation(st())?.id, a)
  // → continues the live service (was: jumped into B), and the operator's view stays on B
  st().goNext()
  assert.equal(text(), 'a3')
  assert.equal(st().currentSlideId, b1.id)
  assert.equal(st().currentPresentationId, b)
  st().goPrev()
  assert.equal(text(), 'a2')

  // Clicking a slide of B takes B live
  st().goLive(b1.id)
  assert.equal(text(), 'b1')
  assert.equal(livePresentation(st())?.id, b)
  assert.equal(st().currentSlideId, b1.id)

  // Nothing live: → starts in the service on screen
  st().clear('all')
  assert.equal(st().livePresentationId, null)
  st().goNext()
  assert.equal(text(), 'b1')

  // Deleting the service on air clears it from the screen
  st().setCurrentPresentation(a)
  st().goLive(a1.id)
  st().setCurrentPresentation(b)
  st().deletePresentation(a)
  assert.equal(st().liveSlideId, null)
  assert.equal(text(), null)
  st().deletePresentation(b)
  console.log('check: live ok')
}

// Pro6 slide operations: drag & drop moves, paste, media slides, disabled slides, cues, live-safe delete.
import assert from 'node:assert/strict'
import { moveItemTo, serviceItems } from '../../src/renderer/src/helpers/serviceItems'
import { cloneSlides, moveSlides } from '../../src/renderer/src/helpers/slideMoves'
import { createBlankSlide } from '../../src/renderer/src/helpers/slideFactory'
import { useStore } from '../../src/renderer/src/store'
import { deleteSlidesSafely } from '../../src/renderer/src/store/commands'
import type { Slide, SlideGroup } from '../../src/renderer/src/types'

const g = (id: string): SlideGroup => ({ id, title: id, kind: 'song' })
const sl = (id: string, group?: SlideGroup): Slide => ({ ...createBlankSlide(), id, group })

export function checkSlideOps(): void {
  // ── moveSlides: ids kept, moved slides join the target's item; null = end, keeping their group
  const A = g('A')
  const B = g('B')
  const base = [sl('a1', A), sl('a2', A), sl('b1', B), sl('b2', B)]
  const moved = moveSlides(base, ['a1'], 'b2', 'after')
  assert.deepEqual(moved.map((s) => s.id), ['a2', 'b1', 'b2', 'a1'])
  assert.equal(moved[3].group?.id, 'B') // joined item B
  assert.deepEqual(moveSlides(base, ['b1', 'a2'], 'a1', 'before').map((s) => s.id), ['a2', 'b1', 'a1', 'b2']) // keeps their order
  assert.equal(moveSlides(base, ['a1'], 'a1'), base) // onto itself: no-op
  assert.deepEqual(moveSlides(base, ['a1'], null).map((s) => s.id), ['a2', 'b1', 'b2', 'a1'])
  assert.equal(moveSlides(base, ['a1'], null)[3].group?.id, 'A')

  // ── moveItemTo: whole item before another / to the end
  assert.deepEqual(moveItemTo(base, 'B', 'A').map((s) => s.id), ['b1', 'b2', 'a1', 'a2'])
  assert.deepEqual(moveItemTo(base, 'A', null).map((s) => s.id), ['b1', 'b2', 'a1', 'a2'])

  // ── cloneSlides: fresh slide / block / group ids; with an anchor they join its item
  const copies = cloneSlides(base.slice(0, 2))
  assert.ok(copies.every((c, i) => c.id !== base[i].id && c.textBlocks[0].id !== base[i].textBlocks[0].id))
  assert.equal(copies[0].group?.id, copies[1].group?.id)
  assert.notEqual(copies[0].group?.id, 'A')
  assert.equal(cloneSlides([base[0]], base[2])[0].group?.id, 'B')

  // ── Store: paste, media slide, disabled slides, cues, safe delete
  const st = () => useStore.getState()
  const presId = st().createPresentation('Pro6 ops')
  st().addSlideGroup(presId, 'Bài', 'song', [{ content: 's1' }, { content: 's2' }, { content: 's3' }], st().themes[0].id)
  const slides = () => st().presentations.find((p) => p.id === presId)!.slides
  const [s1, s2, s3] = slides()
  const pasted = st().pasteSlides(presId, [s1], s1.id)
  assert.equal(slides()[1].id, pasted[0]) // right after the anchor
  assert.equal(serviceItems(slides()).length, 1) // joined the same item
  useStore.setState({ media: [...st().media, { id: 'bg1', name: 'Nền xanh', path: '/tmp/bg.png', type: 'image' }] })
  const mid = st().insertMediaSlide(presId, st().media.find((m) => m.id === 'bg1')!, null)
  const ms = slides().find((s) => s.id === mid)!
  assert.equal(ms.textBlocks.length, 0)
  assert.equal(ms.background.type, 'image')
  assert.equal(ms.label, 'Nền xanh')
  st().deleteSlides(presId, [pasted[0], mid])

  // Disabled: can't go live; → skips it
  st().setCurrentPresentation(presId)
  st().updateSlides(presId, [s2.id], (s) => ({ ...s, disabled: true }))
  st().goLive(s2.id)
  assert.notEqual(st().liveSlideId, s2.id)
  st().goLive(s1.id)
  st().goNext()
  assert.equal(st().liveSlideId, s3.id) // jumped over the disabled one
  st().goPrev()
  assert.equal(st().liveSlideId, s1.id)

  // Cues: clear media/props/messages (never the slide's text), media, message, timer; dangling refs ignored
  const timerId = st().timers[0].id
  const messageId = st().messages[0].id
  st().setLiveMedia('bg1')
  st().updateSlides(presId, [s3.id], (s) => ({
    ...s,
    cues: [
      { type: 'clear', what: 'all' },
      { type: 'media', mediaId: 'bg1' },
      { type: 'message', messageId },
      { type: 'timer', timerId },
      { type: 'media', mediaId: 'gone' }
    ]
  }))
  st().timerCommand(timerId, 'reset')
  st().goLive(s3.id)
  assert.equal(st().layers.text, true) // the slide stays visible
  assert.equal(st().liveMediaId, 'bg1') // cleared, then the media cue (dangling one ignored)
  assert.equal(st().activeMessageId, messageId)
  assert.equal(st().timers.find((t) => t.id === timerId)!.running, true)
  st().timerCommand(timerId, 'pause')
  st().goLive(s3.id) // re-trigger the live slide (e.g. after F2): cues don't run again
  assert.equal(st().timers.find((t) => t.id === timerId)!.running, false)

  // Safe delete: the slide on screen is never deleted from the UI paths
  deleteSlidesSafely(presId, [s1.id, s3.id])
  assert.ok(slides().some((s) => s.id === s3.id)) // live one kept
  assert.ok(!slides().some((s) => s.id === s1.id))
  assert.equal(st().liveSlideId, s3.id)

  st().clear('all')
  st().timerCommand(timerId, 'reset')
  st().setActiveMessage(null)
  useStore.setState({ media: st().media.filter((m) => m.id !== 'bg1') })
  st().deletePresentation(presId)
  console.log('check: slide ops ok')
}

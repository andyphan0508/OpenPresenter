// Content management: live-safe deletes, service duplication, next-Sunday naming, timer cleanup.
import assert from 'node:assert/strict'
import { commitStep, redo, undo } from '../../src/renderer/src/store/history'
import { formatDate, nextSunday } from '../../src/renderer/src/helpers/serviceDates'
import { useStore } from '../../src/renderer/src/store'

export function checkContent(): void {
  const st = () => useStore.getState()
  const theme = st().themes[0].id
  const slidesOf = (id: string) => st().presentations.find((p) => p.id === id)!.slides

  // deleteSlide on the live slide clears the output
  const a = st().createPresentation('Nguồn')
  st().addSlideGroup(a, 'Bài 1', 'song', [{ content: 'x1' }, { content: 'x2' }], theme)
  st().addSlideGroup(a, 'Bài 2', 'song', [{ content: 'y1' }], theme)
  st().updateGroup(a, slidesOf(a)[0].group!.id, { programItem: { id: 'i1', sig: 's' } })
  st().goLive(slidesOf(a)[1].id)
  st().deleteSlide(a, slidesOf(a)[1].id)
  assert.equal(st().liveSlideId, null)
  assert.equal(st().livePresentationId, null)

  // duplicatePresentation: all-new ids, same grouping, no program linkage
  useStore.setState((s) => ({ presentations: s.presentations.map((p) => (p.id === a ? { ...p, program: { id: 'prog', updatedAt: 'u' } } : p)) }))
  const src = st().presentations.find((p) => p.id === a)!
  const d = st().duplicatePresentation(a)
  const copy = slidesOf(d)
  const ids = (ps: typeof copy) => ps.flatMap((s) => [s.id, ...s.textBlocks.map((b) => b.id)])
  const oldIds = new Set(st().presentations.filter((p) => p.id !== d).flatMap((p) => ids(p.slides)))
  assert.ok(ids(copy).every((i) => !oldIds.has(i)))
  assert.deepEqual(copy.map((s) => s.textBlocks[0].content), src.slides.map((s) => s.textBlocks[0].content))
  const keys = (ps: typeof copy) => new Set(ps.map((s) => s.group?.id))
  assert.equal(keys(copy).size, keys(src.slides).size)
  assert.ok([...keys(copy)].every((k) => !keys(src.slides).has(k)))
  assert.deepEqual(copy.map((s) => s.group?.title), src.slides.map((s) => s.group?.title))
  assert.ok(copy.every((s) => !s.group?.programItem))
  assert.equal(st().presentations.find((p) => p.id === d)!.program, undefined)
  assert.equal(st().currentPresentationId, d)

  // nextSunday: Wed 2026-11-11 → Sun 15; Sun stays; Sat → next day
  const f = (y: number, m: number, day: number) => formatDate(nextSunday(new Date(y, m - 1, day)))
  assert.equal(f(2026, 11, 11), '15/11/2026')
  assert.equal(f(2026, 11, 15), '15/11/2026')
  assert.equal(f(2026, 11, 14), '15/11/2026')
  assert.equal(f(2026, 12, 30), '03/01/2027')

  // deleteTimer clears message references
  const t = st().addTimer()
  const mid = st().addMessage()
  st().updateMessage(mid, { timerId: t })
  st().deleteTimer(t)
  assert.equal(st().messages.find((m) => m.id === mid)!.timerId, undefined)
  // Undo / redo keep the selection valid: undoing a duplicate goes back to an existing service,
  // redoing it (or undoing a delete) opens the service that came back.
  {
    const st = () => useStore.getState()
    const src = st().createPresentation('Gốc undo')
    st().addSlideGroup(src, 'Bài', 'song', [{ content: 'x' }], st().themes[0].id)
    commitStep()
    const copy = st().duplicatePresentation(src)
    assert.equal(st().currentPresentationId, copy)
    undo()
    assert.ok(st().presentations.some((p) => p.id === st().currentPresentationId)) // not the vanished copy
    redo()
    assert.equal(st().currentPresentationId, copy) // the copy came back → it is opened
    commitStep()
    st().deletePresentation(copy)
    undo()
    assert.equal(st().currentPresentationId, copy) // undo of a delete reopens it
    st().deletePresentation(copy)
    st().deletePresentation(src)
  }
  console.log('check: content ok')
}

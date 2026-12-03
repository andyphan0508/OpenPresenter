// Slide stacks: add a slide inside a stack, new stack, rename, collapse + auto-expand on go live.
import assert from 'node:assert/strict'
import { serviceItems } from '../../src/renderer/src/helpers/serviceItems'
import { createBlankSlide } from '../../src/renderer/src/helpers/slideFactory'
import { useStore } from '../../src/renderer/src/store'
import type { Presentation, Slide, SlideGroup } from '../../src/renderer/src/types'

const grp: SlideGroup = { id: 'G', title: 'Bài 1', kind: 'song' }
const sl = (id: string, group?: SlideGroup, extra: Partial<Slide> = {}): Slide => ({ ...createBlankSlide(), id, group, ...extra })

export function checkStacks(): void {
  const st = () => useStore.getState()
  const ids = () => st().presentations[0].slides.map((s) => s.id)
  const pres: Presentation = {
    id: 'P',
    name: 'T',
    createdAt: '',
    updatedAt: '',
    slides: [
      sl('a1', grp, { themeId: 'th1' }),
      sl('a2', grp, { themeId: 'th1', background: { type: 'color', value: '#123456' } }),
      sl('u1'),
      sl('b1', { id: 'B', title: 'Bài 2', kind: 'song' })
    ]
  }
  useStore.setState({ presentations: [pres], currentPresentationId: 'P', collapsedItems: [], liveSlideId: null, livePresentationId: null })

  // Add into a grouped stack: at its end, same group, theme + background of the last slide, becomes current, not live
  const n1 = st().addSlideToItem('P', 'G')
  assert.deepEqual(ids(), ['a1', 'a2', n1, 'u1', 'b1'])
  const s1 = st().presentations[0].slides[2]
  assert.equal(s1.group?.id, 'G')
  assert.equal(s1.themeId, 'th1')
  assert.deepEqual(s1.background, { type: 'color', value: '#123456' })
  assert.equal(s1.textBlocks[0].content, '')
  assert.equal(st().currentSlideId, n1)
  assert.equal(st().liveSlideId, null)

  // After a middle slide
  const n2 = st().addSlideToItem('P', 'G', 'a1')
  assert.deepEqual(ids(), ['a1', n2, 'a2', n1, 'u1', 'b1'])

  // Ungrouped single slide: both now share one new group
  const n3 = st().addSlideToItem('P', 'u1')
  const at = (id: string) => st().presentations[0].slides.find((s) => s.id === id)!
  assert.deepEqual(ids(), ['a1', n2, 'a2', n1, 'u1', n3, 'b1'])
  assert.ok(at('u1').group && at('u1').group!.id === at(n3).group?.id)
  assert.equal(serviceItems(st().presentations[0].slides).length, 3)

  // New stack after a stack: ungrouped, right after the whole stack; null = end
  const n4 = st().addStackAfter('P', 'G')
  assert.deepEqual(ids(), ['a1', n2, 'a2', n1, n4, 'u1', n3, 'b1'])
  assert.equal(at(n4).group, undefined)
  const n5 = st().addStackAfter('P', null)
  assert.equal(ids()[ids().length - 1], n5)
  assert.equal(st().addStackAfter('P', 'nope'), '') // unknown key: no-op
  assert.equal(st().addSlideToItem('P', 'nope'), '')

  // Rename: grouped keeps its group id; ungrouped gets a 'text' group; empty = ignored
  st().renameItem('P', 'G', '  Thờ phượng ')
  assert.ok(['a1', n2, 'a2', n1].every((id) => at(id).group?.title === 'Thờ phượng' && at(id).group?.id === 'G'))
  st().renameItem('P', n4, 'Thông báo')
  assert.equal(at(n4).group?.title, 'Thông báo')
  assert.equal(at(n4).group?.kind, 'text')
  st().renameItem('P', 'B', '   ')
  assert.equal(at('b1').group?.title, 'Bài 2')

  // Collapse toggle + go live into a collapsed stack expands only that stack
  st().toggleItemCollapsed('G')
  st().toggleItemCollapsed('B')
  assert.deepEqual(st().collapsedItems, ['G', 'B'])
  st().toggleItemCollapsed('B')
  st().toggleItemCollapsed('B')
  assert.deepEqual(st().collapsedItems, ['G', 'B'])
  st().goLive('a2')
  assert.deepEqual(st().collapsedItems, ['B'])
  st().goLive('a1') // already expanded: untouched
  assert.deepEqual(st().collapsedItems, ['B'])
  st().setCollapsedItems([])
  assert.deepEqual(st().collapsedItems, [])
}

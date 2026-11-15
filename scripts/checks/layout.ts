// ProPresenter 6 layout: contiguous / single-item grid, and the Logo (F6) command.
import assert from 'node:assert/strict'
import { isContiguous, serviceItems, shownItems } from '../../src/renderer/src/helpers/serviceItems'
import { useStore } from '../../src/renderer/src/store'

export function checkLayout(): void {
  // ── Grid shows every item (Pro7, or Pro6 + "Liền mạch") or only the current one (Pro6)
  assert.equal(isContiguous({ uiLayout: 'pro7', contiguous: false }), true)
  assert.equal(isContiguous({ uiLayout: 'pro6', contiguous: false }), false)
  const s = useStore.getState()
  const presId = s.createPresentation('Bố cục')
  s.addSlideGroup(presId, 'A', 'text', [{ content: 'a1' }, { content: 'a2' }], s.themes[0].id)
  const b1 = s.addSlideGroup(presId, 'B', 'text', [{ content: 'b1' }], s.themes[0].id)!
  const items = serviceItems(useStore.getState().presentations.find((p) => p.id === presId)!.slides)
  assert.equal(shownItems(items, true, b1).length, 2)
  assert.deepEqual(shownItems(items, false, b1).map((i) => i.group?.title), ['B'])
  assert.deepEqual(shownItems(items, false, null).map((i) => i.group?.title), ['A']) // nothing selected → first item

  // ── Logo: nothing configured → no-op; configured → slide off, logo on the media layer; a slide or Clear All ends it
  useStore.setState({ settings: { ...useStore.getState().settings, logoMediaId: '' } })
  assert.equal(useStore.getState().showLogo(), false)
  useStore.setState({ media: [...useStore.getState().media, { id: 'logo', name: 'Logo', path: '/tmp/logo.png', type: 'image' }] })
  useStore.setState({ settings: { ...useStore.getState().settings, logoMediaId: 'logo' } })
  useStore.getState().setCurrentPresentation(presId)
  useStore.getState().goLive(b1)
  assert.equal(useStore.getState().showLogo(), true)
  assert.equal(useStore.getState().liveSlideId, null)
  assert.equal(useStore.getState().liveMediaId, 'logo')
  assert.equal(useStore.getState().logoOn, true)
  useStore.getState().goLive(b1) // a slide replaces the logo instead of sitting on top of it
  assert.equal(useStore.getState().liveMediaId, null)
  assert.equal(useStore.getState().logoOn, false)
  useStore.getState().showLogo()
  useStore.getState().clear('all')
  assert.equal(useStore.getState().logoOn, false)
  assert.equal(useStore.getState().liveMediaId, null)
  console.log('check: layout ok')
}

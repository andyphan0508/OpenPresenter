// Simple mode, the grid showing the whole service, and the Logo (F6) command.
import assert from 'node:assert/strict'
import { setSimpleMode, SIMPLE_MIN_TILE } from '../../src/renderer/src/helpers/simpleMode'
import { visibleSlides } from '../../src/renderer/src/helpers/serviceItems'
import { useStore } from '../../src/renderer/src/store'

export function checkLayout(): void {
  const s = useStore.getState()
  const presId = s.createPresentation('Bố cục')
  s.addSlideGroup(presId, 'A', 'text', [{ content: 'a1' }, { content: 'a2' }], s.themes[0].id)
  const b1 = s.addSlideGroup(presId, 'B', 'text', [{ content: 'b1' }], s.themes[0].id)!
  assert.equal(visibleSlides(useStore.getState().presentations.find((p) => p.id === presId)!.slides).length, 3) // whole service on screen

  // ── Simple mode: bigger tiles, hidden bin closed, hidden tab falls back to audio
  useStore.setState({ bottomBin: 'ocr', rightTab: 'props' })
  setSimpleMode(true)
  assert.equal(useStore.getState().settings.simpleMode, true)
  assert.ok(useStore.getState().settings.gridSize >= SIMPLE_MIN_TILE)
  assert.equal(useStore.getState().bottomBin, null)
  assert.equal(useStore.getState().rightTab, 'audio')
  setSimpleMode(false)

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

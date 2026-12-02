// Video loop: media items loop by default; "Lặp lại" flips the live video at its real source.
import assert from 'node:assert/strict'
import { mediaBackground } from '../../src/renderer/src/api/media'
import { liveVideoSource, mediaLoops, toggleLiveLoop } from '../../src/renderer/src/helpers/liveVideo'
import { useStore } from '../../src/renderer/src/store'

export function checkVideoLoop(): void {
  const st = () => useStore.getState()
  const toggle = () => toggleLiveLoop(st, useStore.setState)
  const vbg = (url: string, loop: boolean) => ({ type: 'video' as const, url, loop, muted: true })

  // Default: loop unless explicitly off (older data may hold loop: false — the toggle turns it on).
  assert.equal(mediaLoops({}), true)
  assert.equal(mediaLoops({ loop: false }), false)
  assert.equal(mediaBackground({ id: 'v', name: 'v', path: '/v.mp4', type: 'video' }).type === 'video' && (mediaBackground({ id: 'v', name: 'v', path: '/v.mp4', type: 'video' }) as { loop: boolean }).loop, true)

  // Slide's own video background.
  const presId = st().createPresentation('Lặp video')
  st().addSlideGroup(presId, 'Nền', 'custom', [{ content: 'a' }, { content: 'b' }], '')
  const [s1, s2] = st().presentations.find((p) => p.id === presId)!.slides
  st().updateSlides(presId, [s1.id, s2.id], (x) => ({ ...x, themeId: undefined, background: vbg('media://x', false) }))
  st().goLive(s1.id)
  assert.deepEqual(liveVideoSource(st()), { kind: 'slide', presId, slideId: s1.id, loop: false })
  assert.equal(toggle(), true)
  const slides = st().presentations.find((p) => p.id === presId)!.slides
  assert.equal(slides[0].background.type === 'video' && slides[0].background.loop, true)
  assert.equal(slides[1].background.type === 'video' && slides[1].background.loop, false) // only the live slide

  // Media layer wins over the slide background.
  st().addMedia([{ name: 'clip', path: '/clip.mp4', type: 'video', loop: false }])
  const clip = st().media[st().media.length - 1]
  st().setLiveMedia(clip.id)
  assert.equal(liveVideoSource(st())?.kind, 'media')
  assert.equal(toggle(), true)
  assert.equal(st().media.find((m) => m.id === clip.id)!.loop, true)
  st().setLiveMedia(null)

  // Theme video: flips the theme (every slide using it).
  const theme = st().themes[0]
  const themeBg = theme.background
  st().updateTheme(theme.id, { background: vbg('media://t', true) })
  st().updateSlides(presId, [s2.id], (x) => ({ ...x, themeId: theme.id }))
  st().goLive(s2.id)
  assert.deepEqual(liveVideoSource(st()), { kind: 'theme', id: theme.id, loop: true })
  assert.equal(toggle(), false)
  const tb = st().themes.find((t) => t.id === theme.id)!.background
  assert.equal(tb.type === 'video' && tb.loop, false)

  // Text-only output or no video → nothing to toggle.
  st().clear('all')
  assert.equal(liveVideoSource(st()), null)
  assert.equal(toggle(), null)

  st().updateTheme(theme.id, { background: themeBg })
  st().deletePresentation(presId)
  console.log('check: video loop ok')
}

// Audio: media type, audio slide + cue, live audio layer, clears, bin filters, not persisted.
import assert from 'node:assert/strict'
import { mediaTypeOf } from '../../src/renderer/src/helpers/dnd'
import { filterMedia } from '../../src/renderer/src/helpers/mediaFilter'
import { mediaSlide } from '../../src/renderer/src/helpers/slideMoves'
import { useStore } from '../../src/renderer/src/store'
import { snapshot } from '../../src/renderer/src/store/persistence'
import type { MediaItem } from '../../src/renderer/src/types'

export function checkAudio(): void {
  const st = () => useStore.getState()
  for (const f of ['x.mp3', 'x.m4a', 'x.wav', 'X.FLAC']) assert.equal(mediaTypeOf(f), 'audio', f)
  assert.equal(mediaTypeOf('x.mp4'), 'video')
  assert.equal(mediaTypeOf('x.png'), 'image')

  st().addMedia([{ name: 'Bài ca', path: '/bai.mp3', type: 'audio' }, { name: 'Ảnh', path: '/a.png', type: 'image' }])
  const [audio, image] = st().media.slice(-2)

  // The audio slide: no text, plain background, one audio cue.
  const slide = mediaSlide(audio)
  assert.equal(slide.textBlocks.length, 0)
  assert.equal(slide.background.type, 'color')
  assert.equal(slide.label, 'Bài ca')
  assert.deepEqual(slide.cues, [{ type: 'audio', mediaId: audio.id }])
  assert.equal(mediaSlide(image).cues, undefined)

  const presId = st().createPresentation('Âm thanh')
  st().addSlideGroup(presId, 'Lời', 'custom', [{ content: 'chữ' }], '')
  const textId = st().presentations.find((p) => p.id === presId)!.slides[0].id
  const audioId = st().insertMediaSlide(presId, audio, null)
  const slideOf = (id: string) => st().presentations.find((p) => p.id === presId)!.slides.find((x) => x.id === id)!

  st().goLive(audioId)
  assert.equal(st().liveAudioId, audio.id)
  st().setLiveAudio(null)
  st().goLive(audioId) // same slide again: no cue, no restart
  assert.equal(st().liveAudioId, null)
  st().goLive(textId)
  st().goLive(audioId)
  assert.equal(st().liveAudioId, audio.id)
  st().goLive(textId) // audio keeps playing across slide changes
  assert.equal(st().liveAudioId, audio.id)

  // Dangling or non-audio references are ignored.
  st().clear('audio')
  assert.equal(st().liveAudioId, null)
  st().updateSlides(presId, [textId], (x) => ({ ...x, cues: [{ type: 'audio', mediaId: 'gone' }, { type: 'audio', mediaId: image.id }] }))
  st().goLive(audioId)
  st().clear('audio')
  st().goLive(textId)
  assert.equal(st().liveAudioId, null)
  assert.equal(st().liveMediaId, null)

  // Clears: clear('audio'), clear('all'), clear cues. Own text stays.
  st().setLiveAudio(audio.id)
  st().clear('all')
  assert.equal(st().liveAudioId, null)
  for (const what of ['audio', 'all'] as const) {
    st().setLiveAudio(audio.id)
    st().updateSlides(presId, [textId], (x) => ({ ...x, cues: [{ type: 'clear', what }] }))
    st().goLive(audioId)
    st().goLive(textId)
    assert.equal(st().liveAudioId, null, `cue clear ${what}`)
    assert.equal(slideOf(textId).textBlocks[0].content, 'chữ')
  }

  // Bin filters.
  const list: MediaItem[] = [audio, image]
  assert.deepEqual(filterMedia(list, { by: 'audio' }, '').map((m) => m.id), [audio.id])
  assert.deepEqual(filterMedia(list, { by: 'role', role: 'background' }, '').map((m) => m.id), [image.id])
  assert.deepEqual(filterMedia(list, { by: 'role', role: 'foreground' }, '').map((m) => m.id), [])

  // Not persisted, not a document key.
  assert.ok(!('liveAudioId' in snapshot(st())))
  console.log('check: audio ok')
}

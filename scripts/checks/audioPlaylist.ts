// Audio playlists: queue helper, playlist CRUD, removeMedia cleanup, cue interrupt keeps the resume point, clears stop the queue.
import assert from 'node:assert/strict'
import { moveItem, nextTrack, prevTrack, reindex, resolveTrack } from '../../src/renderer/src/helpers/audioQueue'
import { useStore } from '../../src/renderer/src/store'
import { snapshot } from '../../src/renderer/src/store/persistence'
import type { MediaItem } from '../../src/renderer/src/types'

export function checkAudioPlaylist(): void {
  const st = () => useStore.getState()
  const mk = (id: string, type: MediaItem['type'] = 'audio'): MediaItem => ({ id, name: id, path: `/${id}.mp3`, type })

  // ── pure helper: a, (deleted), c, (image), e
  const media = [mk('a'), mk('c'), mk('img', 'image'), mk('e')]
  const items = ['a', 'gone', 'c', 'img', 'e']
  assert.equal(resolveTrack(items, media, 1), 2)
  assert.equal(resolveTrack(items, media, 3), 4)
  assert.equal(resolveTrack(items, media, 5), null)
  assert.equal(nextTrack(items, media, 0, 'off', true), 2) // skips deleted
  assert.equal(nextTrack(items, media, 2, 'off', true), 4) // skips non-audio
  assert.equal(nextTrack(items, media, 4, 'off', true), null) // end: stop
  assert.equal(nextTrack(items, media, 4, 'all', true), 0) // wraps
  assert.equal(nextTrack(items, media, 2, 'one', true), 2) // same track when it ended
  assert.equal(nextTrack(items, media, 2, 'one', false), 4) // manual next still moves
  assert.equal(nextTrack(['a'], media, 0, 'all', true), 0) // single track wraps onto itself
  assert.equal(prevTrack(items, media, 4, 5), 4) // > 3 s: restart
  assert.equal(prevTrack(items, media, 4, 1), 2)
  assert.equal(prevTrack(items, media, 0, 1), 0) // first track restarts
  assert.deepEqual(moveItem(['x', 'y', 'z'], 0, 3), ['y', 'z', 'x'])
  assert.deepEqual(moveItem(['x', 'y', 'z'], 2, 0), ['z', 'x', 'y'])
  assert.equal(reindex(['x', 'y', 'z'], ['y', 'z'], 2), 1) // removed earlier: follow the track
  assert.equal(reindex(['x', 'y', 'z'], ['x', 'z'], 1), 1) // current removed: next one takes the index

  // ── store: playlist CRUD
  st().addMedia([{ name: 'A', path: '/a.mp3', type: 'audio' }, { name: 'B', path: '/b.mp3', type: 'audio' }, { name: 'C', path: '/c.mp3', type: 'audio' }, { name: 'Ảnh', path: '/i.png', type: 'image' }])
  const [a, b, c, img] = st().media.slice(-4)
  const pl = st().createAudioPlaylist('Thờ phượng')
  st().addToAudioPlaylist(pl, [a.id, img.id, b.id, c.id]) // image ignored
  const plItems = () => st().audioPlaylists.find((p) => p.id === pl)!.items
  assert.deepEqual(plItems(), [a.id, b.id, c.id])
  st().addToAudioPlaylist(pl, [c.id], 0)
  assert.deepEqual(plItems(), [c.id, a.id, b.id, c.id])
  st().setAudioPlaylistItems(pl, [a.id, b.id, c.id])
  st().renameAudioPlaylist(pl, 'Chúc tụng')
  assert.equal(st().audioPlaylists[0].name, 'Chúc tụng')
  assert.ok('audioPlaylists' in snapshot(st()))
  assert.ok(!('audioQueue' in snapshot(st())) && !('audioResume' in snapshot(st())))

  // ── queue: play, ended → next, off at the end stops and rewinds the resume point
  assert.ok(st().playAudioPlaylist(pl, 0))
  assert.equal(st().liveAudioId, a.id)
  st().stepAudio(1, 0, true)
  assert.equal(st().liveAudioId, b.id)
  assert.deepEqual(st().audioQueue, { playlistId: pl, index: 1 })
  st().stepAudio(-1, 5) // > 3 s: restart
  assert.equal(st().liveAudioId, b.id)
  st().stepAudio(-1, 1)
  assert.equal(st().liveAudioId, a.id)
  st().updateSettings({ audioRepeat: 'all' })
  st().playAudioPlaylist(pl, 2)
  st().stepAudio(1, 0, true)
  assert.equal(st().liveAudioId, a.id, 'repeat all wraps')
  st().updateSettings({ audioRepeat: 'off' })
  st().playAudioPlaylist(pl, 2)
  st().stepAudio(1, 0, true)
  assert.equal(st().liveAudioId, null)
  assert.equal(st().audioQueue, null)
  assert.deepEqual(st().audioResume, { playlistId: pl, index: 0 })

  // ── removeMedia: leaves playlists, queue index follows, no crash
  st().playAudioPlaylist(pl, 2) // c
  st().removeMedia(a.id)
  assert.deepEqual(plItems(), [b.id, c.id])
  assert.deepEqual(st().audioQueue, { playlistId: pl, index: 1 })
  assert.equal(st().liveAudioId, c.id)
  st().removeMedia(c.id) // the playing track: stops, queue gone
  assert.equal(st().liveAudioId, null)
  assert.equal(st().audioQueue, null)
  st().stepAudio(1) // resume point past the list: no crash, stops
  assert.equal(st().liveAudioId, null)

  // ── a cue interrupts the playlist but the resume point stays
  st().addMedia([{ name: 'Cue', path: '/cue.mp3', type: 'audio' }])
  const cue = st().media.at(-1)!
  st().addToAudioPlaylist(pl, [cue.id]) // [b, cue]
  st().playAudioPlaylist(pl, 0)
  const presId = st().createPresentation('PL')
  const slideId = st().insertMediaSlide(presId, cue, null)
  st().goLive(slideId)
  assert.equal(st().liveAudioId, cue.id)
  assert.equal(st().audioQueue, null)
  assert.deepEqual(st().audioResume, { playlistId: pl, index: 0 })
  st().resumeAudio() // ▶ resumes at the track it was on
  assert.equal(st().liveAudioId, b.id)
  assert.deepEqual(st().audioQueue, { playlistId: pl, index: 0 })

  // media-bin click (single track) also keeps the resume point
  st().setLiveAudio(cue.id)
  assert.equal(st().audioQueue, null)
  assert.deepEqual(st().audioResume, { playlistId: pl, index: 0 })

  // ── clears stop the queue; resume point stays
  for (const what of ['audio', 'all'] as const) {
    st().playAudioPlaylist(pl, 0)
    st().clear(what)
    assert.equal(st().liveAudioId, null, what)
    assert.equal(st().audioQueue, null, what)
    assert.deepEqual(st().audioResume, { playlistId: pl, index: 0 }, what)
  }

  // ── delete playing playlist stops it
  st().playAudioPlaylist(pl, 0)
  st().deleteAudioPlaylist(pl)
  assert.equal(st().liveAudioId, null)
  assert.equal(st().audioResume, null)
  assert.equal(st().audioPlaylists.length, 0)
  console.log('check: audioPlaylist ok')
}

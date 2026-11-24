// Media bin: sidebar filters, search, sort.
import assert from 'node:assert/strict'
import { countByTag, filterMedia, sortMedia } from '../../src/renderer/src/helpers/mediaFilter'
import type { MediaItem } from '../../src/renderer/src/types'

const m = (id: string, name: string, type: 'image' | 'video', extra: Partial<MediaItem> = {}): MediaItem => ({ id, name, path: `/${name}`, type, ...extra })

export function checkMediaBin(): void {
  const list = [m('1', 'Thập tự', 'image', { tag: 'red' }), m('2', 'Biển', 'video', { role: 'foreground', tag: 'blue' }), m('3', 'Anh', 'image', { role: 'background' })]
  const ids = (x: MediaItem[]) => x.map((i) => i.id)
  assert.deepEqual(ids(filterMedia(list, { by: 'all' }, '')), ['1', '2', '3'])
  assert.deepEqual(ids(filterMedia(list, { by: 'role', role: 'background' }, '')), ['1', '3']) // no role = background
  assert.deepEqual(ids(filterMedia(list, { by: 'role', role: 'foreground' }, '')), ['2'])
  assert.deepEqual(ids(filterMedia(list, { by: 'tag', tag: 'blue' }, '')), ['2'])
  assert.deepEqual(ids(filterMedia(list, { by: 'all' }, 'thap tu')), ['1']) // diacritic-insensitive
  assert.deepEqual(ids(filterMedia(list, { by: 'tag', tag: 'red' }, 'bien')), [])
  assert.equal(countByTag(list, 'red'), 1)
  assert.equal(sortMedia(list, 'manual'), list)
  assert.deepEqual(ids(sortMedia(list, 'name')), ['3', '2', '1'])
  assert.deepEqual(ids(sortMedia(list, 'type')), ['3', '1', '2']) // images (by name) then videos
}

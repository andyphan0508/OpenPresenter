// Video cost: MP4 box probe, heavy decision, URL follow-up after optimizing.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { mediaUrl } from '../../src/renderer/src/api/media'
import { canOptimize, isHeavy, measureVideo, needsPerfCheck, swapVideoUrl, type DecodingInfo } from '../../src/renderer/src/helpers/videoPerf'
import { codecForFourcc, probeVideo } from '../../src/main/services/videoProbe'
import { useStore } from '../../src/renderer/src/store'
import { commitStep, resetHistory, undo } from '../../src/renderer/src/store/history'
import type { MediaItem } from '../../src/renderer/src/types'

const box = (type: string, ...body: Buffer[]) => {
  const data = Buffer.concat(body)
  const head = Buffer.alloc(8)
  head.writeUInt32BE(8 + data.length, 0)
  head.write(type, 4, 'latin1')
  return Buffer.concat([head, data])
}
const u32 = (n: number) => Buffer.from([(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255])

// Minimal track: hdlr + stsd with one visual sample entry (78-byte header, width/height at +24).
function trak(handler: string, fourcc: string, w: number, h: number, avcC?: Buffer) {
  const entryHead = Buffer.alloc(78)
  entryHead.writeUInt16BE(w, 24)
  entryHead.writeUInt16BE(h, 26)
  const entry = box(fourcc, entryHead, avcC ? box('avcC', avcC) : Buffer.alloc(0))
  const stsd = box('stsd', u32(0), u32(1), entry)
  const hdlr = box('hdlr', u32(0), u32(0), Buffer.from(handler, 'latin1'))
  return box('trak', box('tkhd', Buffer.alloc(84)), box('mdia', hdlr, box('minf', box('stbl', stsd))))
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'op-probe-'))
const write = (name: string, ...parts: Buffer[]) => {
  const f = path.join(tmp, name)
  fs.writeFileSync(f, Buffer.concat(parts))
  return f
}

export async function checkVideoPerf(): Promise<void> {
  // ── Box parser: moov first, moov after a big mdat (typical for camera files), audio track skipped
  const ftyp = box('ftyp', Buffer.from('isom0000isom', 'latin1'))
  const av1 = box('moov', trak('soun', 'mp4a', 0, 0), trak('vide', 'av01', 3840, 2160))
  assert.deepEqual(await probeVideo(write('a.mp4', ftyp, av1, box('mdat', Buffer.alloc(10)))), { fourcc: 'av01', codec: 'av01.0.08M.08', width: 3840, height: 2160 })
  const h264 = box('moov', trak('vide', 'avc1', 1920, 1080, Buffer.from([1, 0x64, 0, 0x28, 0xff])))
  const big = box('mdat', Buffer.alloc(300_000))
  assert.deepEqual(await probeVideo(write('b.mp4', ftyp, big, h264)), { fourcc: 'avc1', codec: 'avc1.640028', width: 1920, height: 1080 }) // moov after mdat
  const high = box('moov', trak('vide', 'avc1', 1280, 720, Buffer.from([1, 0x4d, 0x40, 0x1f, 0xff])))
  assert.equal((await probeVideo(write('c.mp4', ftyp, high)))?.codec, 'avc1.4d401f') // exact profile/level from avcC
  // 64-bit mdat size (size field 1)
  const large = Buffer.concat([u32(1), Buffer.from('mdat', 'latin1'), Buffer.from([0, 0, 0, 0, 0, 0, 0, 16]), Buffer.alloc(0)])
  assert.equal((await probeVideo(write('d.mov', ftyp, large, av1)))?.fourcc, 'av01')
  // Not an MP4 (webm / garbage / missing / audio only)
  assert.equal(await probeVideo(write('e.webm', Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]))), null)
  assert.equal(await probeVideo(write('f.mp4', ftyp, box('moov', trak('soun', 'mp4a', 0, 0)))), null)
  assert.equal(await probeVideo(path.join(tmp, 'missing.mp4')), null)
  fs.rmSync(tmp, { recursive: true, force: true })
  assert.equal(codecForFourcc('hev1'), 'hvc1.1.6.L150.B0')
  assert.equal(codecForFourcc('vp09'), 'vp09.00.40.08')
  assert.equal(codecForFourcc('apcn'), 'apcn') // unknown fourccs pass through (mediaCapabilities will say unsupported)

  // ── Heavy decision: only "playable but not power efficient" counts
  const info = (supported: boolean, powerEfficient: boolean): DecodingInfo => async () => ({ supported, powerEfficient })
  const probe4k = { fourcc: 'av01', codec: 'av01.0.08M.08', width: 3840, height: 2160 }
  assert.equal((await measureVideo(probe4k, info(true, false), 5)).hw, false)
  assert.equal((await measureVideo(probe4k, info(true, true), 5)).hw, true)
  assert.equal((await measureVideo(probe4k, info(false, false), 5)).hw, true) // cannot play at all: converting would not help
  assert.equal((await measureVideo(probe4k, async () => { throw new Error('x') }, 5)).hw, true)
  assert.deepEqual(await measureVideo(null, info(true, false), 7), { codec: '', width: 0, height: 0, hw: true, checkedAt: 7 })
  const asked: string[] = []
  await measureVideo(probe4k, async (c) => (asked.push(c.video.contentType), { supported: true, powerEfficient: true }))
  assert.deepEqual(asked, ['video/mp4; codecs="av01.0.08M.08"'])

  const v = (perf: Partial<MediaItem['perf']> & { hw: boolean }, extra: Partial<MediaItem> = {}): MediaItem => ({ id: 'x', name: 'x', path: '/x.mp4', type: 'video', perf: { codec: 'av01', width: 1920, height: 1080, checkedAt: 10, ...perf }, ...extra })
  assert.equal(isHeavy(v({ hw: false })), true)
  assert.equal(canOptimize(v({ hw: true })), false) // fine as is
  assert.equal(canOptimize(v({ hw: true, height: 2160, width: 3840 })), true) // "Giảm xuống 1080p"
  assert.equal(canOptimize(v({ hw: false }, { originalPath: '/orig.mp4' })), false) // already optimized
  assert.equal(canOptimize({ id: 'i', name: 'i', path: '/i.png', type: 'image' }), false)
  assert.equal(needsPerfCheck({ id: 'a', name: 'a', path: '/a.mp4', type: 'video' }, 0), true) // never measured
  assert.equal(needsPerfCheck(v({ hw: true, checkedAt: 5 }), 10), true) // measured before this launch
  assert.equal(needsPerfCheck(v({ hw: true, checkedAt: 15 }), 10), false)

  // ── URL follow-up: slides + themes switch, everything else keeps its identity
  const from = mediaUrl('/a.mp4')
  const to = mediaUrl('/opt/a-1080p.mp4')
  const st = () => useStore.getState()
  st().addMedia([{ name: 'a', path: '/a.mp4', type: 'video', perf: { codec: 'av01', width: 3840, height: 2160, hw: false, checkedAt: 1 } }])
  const item = st().media[st().media.length - 1]
  const presId = st().createPresentation('Nền video')
  st().addSlideGroup(presId, 'Nền', 'custom', [{ content: 'a' }, { content: 'b' }], '')
  const [s1, s2] = st().presentations.find((p) => p.id === presId)!.slides
  st().updateSlides(presId, [s1.id], (x) => ({ ...x, themeId: undefined, background: { type: 'video', url: from, loop: true, muted: true } }))
  st().updateSlides(presId, [s2.id], (x) => ({ ...x, themeId: undefined, background: { type: 'video', url: mediaUrl('/other.mp4'), loop: true, muted: true } }))
  const themeId = st().createTheme()
  st().updateTheme(themeId, { background: { type: 'video', url: from, loop: true, muted: true } })

  const before = st()
  const out = swapVideoUrl(before.presentations, before.themes, from, to)
  assert.equal(out.themes.filter((t) => t.background.type === 'video' && t.background.url === to).length, 1)
  const none = swapVideoUrl(before.presentations, before.themes, mediaUrl('/none.mp4'), to)
  assert.ok(none.presentations.every((p, i) => p === before.presentations[i]) && none.themes.every((t, i) => t === before.themes[i])) // no match: same objects

  resetHistory()
  commitStep()
  st().replaceMediaFile(item.id, '/opt/a-1080p.mp4', '/a.mp4')
  const slides = () => st().presentations.find((p) => p.id === presId)!.slides
  assert.equal(slides()[0].background.type === 'video' && slides()[0].background.url, to)
  assert.equal(slides()[1].background.type === 'video' && slides()[1].background.url, mediaUrl('/other.mp4')) // other videos untouched
  assert.equal(st().themes.find((t) => t.id === themeId)!.background.type === 'video' && (st().themes.find((t) => t.id === themeId)!.background as { url: string }).url, to)
  const swapped = st().media.find((m) => m.id === item.id)!
  assert.deepEqual([swapped.path, swapped.originalPath, swapped.perf], ['/opt/a-1080p.mp4', '/a.mp4', undefined])
  undo() // one step brings media, slides and themes back together
  assert.equal(st().media.find((m) => m.id === item.id)!.path, '/a.mp4')
  assert.equal(slides()[0].background.type === 'video' && slides()[0].background.url, from)
  st().deletePresentation(presId)
}

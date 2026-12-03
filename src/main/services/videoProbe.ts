import fs from 'fs'

// Codec + size of an MP4/MOV video track without loading the file: top-level boxes are walked with a
// file handle (moov may sit after a huge mdat), and only moov is read whole.
export interface VideoProbe {
  fourcc: string // sample entry: avc1 / hvc1 / av01 / vp09 / apcn …
  codec: string // generic string for navigator.mediaCapabilities
  width: number
  height: number
}

const MAX_MOOV = 128 * 1024 * 1024
const CODECS: Record<string, string> = {
  avc1: 'avc1.640028', avc3: 'avc1.640028',
  hvc1: 'hvc1.1.6.L150.B0', hev1: 'hvc1.1.6.L150.B0',
  av01: 'av01.0.08M.08', vp09: 'vp09.00.40.08'
}
export const codecForFourcc = (fourcc: string): string => CODECS[fourcc] ?? fourcc

interface Box { type: string; start: number; end: number; body: number }

// Child boxes of buf[from, to).
function boxes(buf: Buffer, from: number, to: number): Box[] {
  const out: Box[] = []
  let p = from
  while (p + 8 <= to) {
    let size = buf.readUInt32BE(p)
    let head = 8
    if (size === 1) {
      if (p + 16 > to) break
      size = Number(buf.readBigUInt64BE(p + 8))
      head = 16
    } else if (size === 0) size = to - p
    if (size < head || p + size > to) break
    out.push({ type: buf.toString('latin1', p + 4, p + 8), start: p, end: p + size, body: p + head })
    p += size
  }
  return out
}

const child = (buf: Buffer, b: Box, type: string) => boxes(buf, b.body, b.end).find((c) => c.type === type)

// moov payload → first video track's sample entry.
export function parseMoov(buf: Buffer, moov: Box): VideoProbe | null {
  for (const trak of boxes(buf, moov.body, moov.end).filter((b) => b.type === 'trak')) {
    const mdia = child(buf, trak, 'mdia')
    const hdlr = mdia && child(buf, mdia, 'hdlr')
    if (!hdlr || buf.toString('latin1', hdlr.body + 8, hdlr.body + 12) !== 'vide') continue
    const minf = child(buf, mdia, 'minf')
    const stbl = minf && child(buf, minf, 'stbl')
    const stsd = stbl && child(buf, stbl, 'stsd')
    if (!stsd || stsd.body + 8 + 36 > stsd.end) return null
    const entry = stsd.body + 8 // version/flags + entry count
    const fourcc = buf.toString('latin1', entry + 4, entry + 8)
    const width = buf.readUInt16BE(entry + 8 + 24)
    const height = buf.readUInt16BE(entry + 8 + 26)
    return { fourcc, codec: avcString(buf, entry, fourcc) ?? codecForFourcc(fourcc), width, height }
  }
  return null
}

// avc1.PPCCLL from the avcC box (visual sample entry header is 78 bytes) — exact profile/level for mediaCapabilities.
function avcString(buf: Buffer, entry: number, fourcc: string): string | null {
  if (fourcc !== 'avc1' && fourcc !== 'avc3') return null
  const size = buf.readUInt32BE(entry)
  const avcC = boxes(buf, entry + 8 + 78, Math.min(entry + size, buf.length)).find((b) => b.type === 'avcC')
  if (!avcC || avcC.body + 4 > avcC.end) return null
  const hex = (o: number) => buf[avcC.body + o].toString(16).padStart(2, '0')
  return `avc1.${hex(1)}${hex(2)}${hex(3)}`
}

// null = not an MP4/MOV, or no readable video track (webm/mkv are out of scope).
export async function probeVideo(file: string): Promise<VideoProbe | null> {
  let fh: fs.promises.FileHandle | undefined
  try {
    fh = await fs.promises.open(file, 'r')
    const { size } = await fh.stat()
    const head = Buffer.alloc(16)
    let pos = 0
    let first = true
    while (pos + 8 <= size) {
      await fh.read(head, 0, 16, pos)
      let len = head.readUInt32BE(0)
      const type = head.toString('latin1', 4, 8)
      let hdr = 8
      if (len === 1) { len = Number(head.readBigUInt64BE(8)); hdr = 16 } else if (len === 0) len = size - pos
      if (first && type !== 'ftyp' && type !== 'moov' && type !== 'mdat' && type !== 'free' && type !== 'wide') return null
      first = false
      if (len < hdr) return null
      if (type === 'moov') {
        if (len > MAX_MOOV) return null
        const buf = Buffer.alloc(len)
        await fh.read(buf, 0, len, pos)
        return parseMoov(buf, { type, start: 0, end: len, body: hdr })
      }
      pos += len
    }
    return null
  } catch {
    return null
  } finally {
    await fh?.close()
  }
}

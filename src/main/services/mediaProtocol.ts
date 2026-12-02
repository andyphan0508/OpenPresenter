import { protocol } from 'electron'
import fs from 'fs'
import path from 'path'
import { Readable } from 'stream'

// media://local/<encodeURIComponent(absolute path)> — lets every window (dev server or file://) show local images/videos/audio.
const MIME: Record<string, string> = {
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.gif': 'image/gif', '.webp': 'image/webp',
  '.mp4': 'video/mp4', '.m4v': 'video/mp4', '.mov': 'video/quicktime', '.webm': 'video/webm',
  '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.aac': 'audio/aac', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.flac': 'audio/flac'
}
export const MEDIA_EXTENSIONS = Object.keys(MIME).map((e) => e.slice(1))

export function registerMediaScheme(): void {
  protocol.registerSchemesAsPrivileged([
    { scheme: 'media', privileges: { secure: true, standard: true, supportFetchAPI: true, stream: true, bypassCSP: true, corsEnabled: true } }
  ])
}

// Lets crossOrigin="anonymous" videos be drawn to a canvas (poster thumbnails).
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Range',
  'Access-Control-Expose-Headers': 'Content-Range, Content-Length, Accept-Ranges'
}

const body = (file: string, opts?: { start: number; end: number }) =>
  Readable.toWeb(fs.createReadStream(file, opts)) as unknown as ReadableStream

export function handleMediaProtocol(): void {
  protocol.handle('media', async (req) => {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...CORS, 'Access-Control-Allow-Methods': 'GET, HEAD' } }) // CORS preflight (Range)
    const file = decodeURIComponent(new URL(req.url).pathname).slice(1)
    const type = MIME[path.extname(file).toLowerCase()]
    if (!type) return new Response('Unsupported media type', { status: 415 })
    const stat = await fs.promises.stat(file).catch(() => null)
    if (!stat?.isFile()) return new Response('Not found', { status: 404 })

    // Range support so videos can loop and seek.
    const range = req.headers.get('range')?.match(/bytes=(\d*)-(\d*)/)
    if (range) {
      const start = range[1] ? +range[1] : 0
      const end = range[2] ? Math.min(+range[2], stat.size - 1) : stat.size - 1
      return new Response(body(file, { start, end }), {
        status: 206,
        headers: {
          ...CORS,
          'Content-Type': type,
          'Content-Length': String(end - start + 1),
          'Content-Range': `bytes ${start}-${end}/${stat.size}`,
          'Accept-Ranges': 'bytes'
        }
      })
    }
    return new Response(body(file), {
      headers: { ...CORS, 'Content-Type': type, 'Content-Length': String(stat.size), 'Accept-Ranges': 'bytes' }
    })
  })
}

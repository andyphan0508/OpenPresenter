import { useEffect, useState } from 'react'

// Still thumbnails for video backgrounds: grids of 150+ tiles must not each run a media pipeline.
// One hidden <video> decodes clips one at a time; results are cached per URL for the session.
const WIDTH = 480
const TIMEOUT_MS = 5000

// Church clips often fade in from black: take a frame ~1 s in (or 10% for short clips).
export const posterTime = (duration: number) => (Number.isFinite(duration) && duration > 0 ? Math.min(1, duration * 0.1) : 0)

const cache = new Map<string, Promise<string | null>>()
let queue: Promise<unknown> = Promise.resolve()
let decoder: HTMLVideoElement | null = null

// Frames to try in order: a near-black one (fade-in, dark intro) moves on to 25% / 50% of the clip.
export const posterTimes = (duration: number) => {
  const first = posterTime(duration) || 0.01 // a no-op seek to 0 would never fire "seeked"
  return Number.isFinite(duration) && duration > 4 ? [first, duration * 0.25, duration * 0.5] : [first]
}
const DARK = 12 // average 0–255 brightness below which a frame counts as black

function render(url: string): Promise<string | null> {
  const v = (decoder ??= Object.assign(document.createElement('video'), { muted: true, preload: 'auto', crossOrigin: 'anonymous' }))
  return new Promise((resolve) => {
    let times: number[] = []
    let best: { canvas: HTMLCanvasElement; light: number } | null = null
    const done = (result: string | null) => {
      clearTimeout(timer)
      v.onloadedmetadata = v.onseeked = v.onerror = null
      v.removeAttribute('src')
      v.load()
      resolve(result)
    }
    const finish = () => (best ? best.canvas.toBlob((b) => done(b ? URL.createObjectURL(b) : null), 'image/jpeg', 0.8) : done(null))
    const timer = setTimeout(() => (best ? finish() : done(null)), TIMEOUT_MS)
    v.onerror = () => done(null)
    v.onloadedmetadata = () => {
      times = posterTimes(v.duration)
      v.currentTime = times.shift()!
    }
    v.onseeked = () => {
      try {
        const c = document.createElement('canvas')
        c.width = WIDTH
        c.height = Math.round((WIDTH * (v.videoHeight || 9)) / (v.videoWidth || 16))
        const ctx = c.getContext('2d', { willReadFrequently: true })!
        ctx.drawImage(v, 0, 0, c.width, c.height)
        const light = brightness(ctx, c.width, c.height)
        if (!best || light > best.light) best = { canvas: c, light }
        if (light >= DARK || !times.length) return finish()
        v.currentTime = times.shift()!
      } catch {
        done(null) // tainted canvas / no frame
      }
    }
    v.src = url
  })
}

// Average brightness from a coarse sample (every 16th pixel is plenty).
function brightness(ctx: CanvasRenderingContext2D, w: number, h: number): number {
  const d = ctx.getImageData(0, 0, w, h).data
  let sum = 0
  let n = 0
  for (let i = 0; i < d.length; i += 64) {
    sum += d[i] + d[i + 1] + d[i + 2]
    n += 3
  }
  return n ? sum / n : 0
}

export function posterFor(url: string): Promise<string | null> {
  let p = cache.get(url)
  if (!p) {
    p = queue.then(() => render(url))
    queue = p
    cache.set(url, p)
  }
  return p
}

// undefined = still decoding, null = failed (caller falls back to a <video>).
export function usePosterUrl(url: string): string | null | undefined {
  const [poster, setPoster] = useState<string | null | undefined>(undefined)
  useEffect(() => {
    let live = true
    setPoster(undefined)
    void posterFor(url).then((r) => live && setPoster(r))
    return () => {
      live = false
    }
  }, [url])
  return poster
}

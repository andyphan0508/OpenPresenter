import { BrowserWindow } from 'electron'
import fs from 'fs'
import path from 'path'
import { tm } from '../i18n'

// Re-encodes a heavy video (AV1, 4K…) to H.264 + AAC, at most 1920×1080, using Chromium itself:
// a hidden window loads a one-<video> page for just that file, every frame goes to a canvas
// and MediaRecorder writes fragmented MP4. Real time (a 30 s clip takes ~30 s) but needs no ffmpeg.
// The page has no preload / Node access; main pulls the recorded chunks by polling executeJavaScript.
const MIME = 'video/mp4;codecs=avc1.640028,mp4a.40.2'
const POLL_MS = 400
const STALL_MS = 30_000

// Runs inside the hidden page. Chunks are base64 strings queued in window.__op for main to collect.
const pageScript = () => `(async () => {
  const v = document.querySelector('video')
  if (!v) throw new Error(${JSON.stringify(tm('Không mở được video'))})
  if (v.readyState < 1) await new Promise((ok, no) => { v.onloadedmetadata = ok; v.onerror = () => no(new Error(${JSON.stringify(tm('Không đọc được video'))})) })
  const scale = Math.min(1, 1920 / v.videoWidth, 1080 / v.videoHeight)
  const even = (n) => Math.max(2, Math.round(n / 2) * 2)
  const c = document.createElement('canvas')
  c.width = even(v.videoWidth * scale); c.height = even(v.videoHeight * scale)
  const g = c.getContext('2d')
  const stream = c.captureStream(30)
  // Audio via WebAudio, not connected to the speakers: the conversion stays silent.
  const ac = new AudioContext(); const dest = ac.createMediaStreamDestination()
  ac.createMediaElementSource(v).connect(dest)
  dest.stream.getAudioTracks().forEach((t) => stream.addTrack(t))
  if (!MediaRecorder.isTypeSupported(${JSON.stringify(MIME)})) throw new Error(${JSON.stringify(tm('Máy này không ghi được H.264'))})
  const rec = new MediaRecorder(stream, { mimeType: ${JSON.stringify(MIME)}, videoBitsPerSecond: 8e6, audioBitsPerSecond: 128000 })
  const op = (window.__op = { chunks: [], done: false, error: null })
  let pending = Promise.resolve()
  const b64 = (blob) => new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(String(r.result).slice(String(r.result).lastIndexOf(',') + 1)); r.readAsDataURL(blob) })
  rec.ondataavailable = (e) => { pending = pending.then(async () => { if (e.data.size) op.chunks.push(await b64(e.data)) }) }
  rec.onstop = () => pending.then(() => { op.done = true })
  rec.onerror = () => { op.error = ${JSON.stringify(tm('Lỗi ghi video'))} }
  v.onerror = () => { op.error = ${JSON.stringify(tm('Lỗi đọc video'))} }
  v.onended = () => rec.stop()
  const draw = () => { g.drawImage(v, 0, 0, c.width, c.height); if (!v.ended) v.requestVideoFrameCallback(draw) }
  v.currentTime = 0
  rec.start(1000)
  v.requestVideoFrameCallback(draw)
  await v.play()
})()`

export interface OptimizeHandle {
  done: Promise<{ ok: true } | { ok: false; error: string; cancelled?: boolean }>
  cancel: () => void
}

export function optimizeVideo(src: string, dest: string, onProgress: (fraction: number) => void): OptimizeHandle {
  const part = dest + '.part'
  const win = new BrowserWindow({
    show: false,
    width: 480,
    height: 270,
    webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false, backgroundThrottling: false }
  })
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  win.webContents.on('will-navigate', (e) => e.preventDefault())

  let cancelled = false
  const cancel = () => {
    cancelled = true
    if (!win.isDestroyed()) win.destroy()
  }

  const done = (async () => {
    try {
      fs.mkdirSync(path.dirname(dest), { recursive: true })
      fs.rmSync(part, { force: true })
      // media:// answers with CORS headers, so a crossorigin video never taints the canvas.
      const page = `<video src="media://local/${encodeURIComponent(src)}" crossorigin="anonymous" preload="auto"></video>`
      await win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(page))
      await win.webContents.executeJavaScript(pageScript(), true)
      let written = 0
      let lastProgress = Date.now()
      for (;;) {
        await new Promise((r) => setTimeout(r, POLL_MS))
        if (cancelled || win.isDestroyed()) throw Object.assign(new Error('cancelled'), { cancelled: true })
        const s = await win.webContents.executeJavaScript(
          `(() => { const v = document.querySelector('video'); const o = window.__op; return { chunks: o.chunks.splice(0), done: o.done, error: o.error, t: v.currentTime, d: v.duration } })()`
        )
        if (s.error) throw new Error(s.error)
        for (const c of s.chunks as string[]) {
          const bytes = Buffer.from(c, 'base64')
          fs.appendFileSync(part, bytes)
          written += bytes.length
          lastProgress = Date.now()
        }
        if (s.d > 0) onProgress(Math.min(1, s.t / s.d))
        if (s.done) break
        if (Date.now() - lastProgress > STALL_MS) throw new Error(tm('Quá trình chuyển đổi bị treo'))
      }
      if (!written) throw new Error(tm('Không có dữ liệu đầu ra'))
      fs.renameSync(part, dest)
      return { ok: true as const }
    } catch (e) {
      fs.rmSync(part, { force: true })
      const c = (e as { cancelled?: boolean }).cancelled === true || cancelled
      return { ok: false as const, error: c ? tm('Đã hủy') : (e as Error).message, ...(c ? { cancelled: true } : {}) }
    } finally {
      if (!win.isDestroyed()) win.destroy()
    }
  })()

  return { done, cancel }
}

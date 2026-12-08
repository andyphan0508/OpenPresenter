import { app, BrowserWindow, ipcMain, sharedTexture } from 'electron'
import { join } from 'path'
import { attachDisplay } from './displayWindows'
import { loadRenderer } from './loadRenderer'
import { tm } from '../i18n'

/**
 * Livestream video path, all on the GPU until the hardware encoder:
 *   offscreen copy of the audience output (shared texture) --main--> encoder window (VideoFrame -> VideoEncoder / AudioEncoder).
 * The encoder window must load a file:// page (WebCodecs needs a secure context); its preload does the work (preload/encoder.ts).
 */

export interface EncoderOptions {
  width: number
  height: number
  fps: number
  videoBitrate: number
  audioDevice: { deviceId: string; label: string } | null
}

export interface EncoderSink {
  onVideo(ptsUs: number, key: boolean, data: Uint8Array): void
  onAudio(ptsUs: number, data: Uint8Array): void
  onWarning(message: string): void
}

let source: BrowserWindow | null = null
let encoder: BrowserWindow | null = null
let listeners: (() => void)[] = []

const alive = (w: BrowserWindow | null): w is BrowserWindow => !!w && !w.isDestroyed()

function listen(channel: string, fn: (...args: any[]) => void) {
  const handler = (e: Electron.IpcMainEvent, ...args: unknown[]) => {
    if (alive(encoder) && e.sender === encoder.webContents) fn(...args)
  }
  ipcMain.on(channel, handler)
  listeners.push(() => ipcMain.removeListener(channel, handler))
}

/** Opens both hidden windows and resolves once the encoder is running. Rejects with a readable message on failure. */
export async function openStreamWindows(o: EncoderOptions, sink: EncoderSink): Promise<void> {
  await closeStreamWindows()

  encoder = new BrowserWindow({
    width: 320,
    height: 240,
    show: false,
    webPreferences: { preload: join(__dirname, '../preload/encoder.js'), sandbox: false, contextIsolation: true, backgroundThrottling: false }
  })
  const enc = encoder
  const started = new Promise<void>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(tm('Bộ mã hoá không khởi động được'))), 10000)
    listen('enc:started', () => (clearTimeout(t), resolve()))
    listen('enc:failed', (msg: string) => (clearTimeout(t), reject(new Error(msg))))
  })
  listen('enc:video', (pts: number, key: boolean, data: Uint8Array) => sink.onVideo(pts, key, data))
  listen('enc:audio', (pts: number, data: Uint8Array) => sink.onAudio(pts, data))
  listen('enc:warn', (msg: string) => sink.onWarning(msg))
  // A page that loads before its preload registered the receiver would stall the texture hand-off.
  const ready = new Promise<void>((resolve) => listen('enc:ready', resolve))
  void enc.loadFile(join(app.getAppPath(), 'resources/encoder.html'))
  await ready
  enc.webContents.send('enc:start', o)
  await started

  source = new BrowserWindow({
    width: o.width,
    height: o.height,
    show: false,
    frame: false,
    backgroundColor: '#000000',
    // deviceScaleFactor 1 → texture pixels = stream size (never follows the screen).
    webPreferences: { sandbox: false, contextIsolation: true, offscreen: { useSharedTexture: true, deviceScaleFactor: 1 }, backgroundThrottling: false, preload: join(__dirname, '../preload/index.js') }
  })
  source.webContents.setFrameRate(o.fps)
  let busy = false
  let dropped = false
  source.webContents.on('paint', async (event) => {
    const tex = event.texture
    if (!tex) return
    // One transfer in flight; anything newer replaces it on the next paint (the encoder repeats the last frame to keep fps steady).
    if (busy || !alive(encoder)) {
      dropped = true
      return tex.release()
    }
    busy = true
    try {
      const imported = sharedTexture.importSharedTexture({ textureInfo: tex.textureInfo, allReferencesReleased: () => tex.release() })
      await sharedTexture.sendSharedTexture({ frame: encoder.webContents.mainFrame, importedSharedTexture: imported })
      imported.release()
    } catch (e) {
      tex.release()
      sink.onWarning(tm('Chuyển khung hình lỗi: {err}', { err: e instanceof Error ? e.message : String(e) }))
    } finally {
      busy = false
      // The newest paint was skipped while sending: repaint so the encoder never keeps a stale slide.
      if (dropped && alive(source)) {
        dropped = false
        source.webContents.invalidate()
      }
    }
  })
  attachDisplay('stream', source)
  loadRenderer(source, 'stream')
}

export async function closeStreamWindows(): Promise<void> {
  if (alive(encoder)) {
    const enc = encoder
    // Let the encoder flush; it answers 'enc:stopped' (or we give up after 3 s).
    await new Promise<void>((resolve) => {
      const t = setTimeout(resolve, 3000)
      ipcMain.once('enc:stopped', () => (clearTimeout(t), resolve()))
      enc.webContents.send('enc:stop')
    })
  }
  for (const off of listeners) off()
  listeners = []
  if (alive(source)) source.destroy()
  if (alive(encoder)) encoder.destroy()
  source = encoder = null
}

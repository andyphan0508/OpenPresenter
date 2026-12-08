import { app, ipcMain } from 'electron'
import crypto from 'crypto'
import path from 'path'
import { readIgnoreGpuBlocklist, writeIgnoreGpuBlocklist } from '../services/gpuFlags'
import { optimizeVideo, type OptimizeHandle } from '../services/videoOptimize'
import { probeVideo } from '../services/videoProbe'
import { tm } from '../i18n'

// Optimized copies live in userData, never next to (or over) the user's originals.
const optimizedPath = (src: string) =>
  path.join(app.getPath('userData'), 'media', 'optimized', `${path.basename(src, path.extname(src))}-${crypto.createHash('md5').update(src).digest('hex').slice(0, 8)}-1080p.mp4`)

let job: OptimizeHandle | null = null // one conversion at a time

export function registerMediaIpc(): void {
  ipcMain.handle('media:probe', (_e, file: string) => (typeof file === 'string' ? probeVideo(file) : null))

  ipcMain.handle('media:optimize', async (e, src: string) => {
    if (typeof src !== 'string') return { ok: false, error: tm('Đường dẫn không hợp lệ') }
    if (job) return { ok: false, error: tm('Đang có video khác được tối ưu') }
    const dest = optimizedPath(src)
    job = optimizeVideo(src, dest, (f) => !e.sender.isDestroyed() && e.sender.send('media:optimize-progress', f))
    const res = await job.done
    job = null
    return res.ok ? { ok: true, path: dest } : res
  })
  ipcMain.handle('media:optimize-cancel', () => job?.cancel())

  ipcMain.handle('perf:gpu-status', () => ({ features: app.getGPUFeatureStatus(), ignoreBlocklist: readIgnoreGpuBlocklist() }))
  ipcMain.handle('perf:set-ignore-blocklist', (_e, on: boolean) => writeIgnoreGpuBlocklist(on === true))
}

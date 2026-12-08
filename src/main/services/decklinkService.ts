import { execFile } from 'child_process'
import { createRequire } from 'module'
import { promisify } from 'util'
import type { DecklinkConfig, DecklinkInfo, DecklinkStatus } from '../../preload'
import { tm } from '../i18n'

/**
 * Blackmagic DeckLink / UltraStudio output through the macadam N-API binding.
 * We load the .node file directly (not macadam's index.js) so no Electron rebuild is needed.
 * Requires Blackmagic Desktop Video installed, then `npm run setup:blackmagic` (builds it for Electron).
 */

// fps = how often the offscreen page repaints (interlaced modes carry 25/29.97 frames per second).
export const FORMATS = [
  { id: 'Hp25', label: '1080p25', fps: 25 },
  { id: 'Hp29', label: '1080p29.97', fps: 30 },
  { id: 'Hp30', label: '1080p30', fps: 30 },
  { id: 'Hp50', label: '1080p50', fps: 50 },
  { id: 'Hp59', label: '1080p59.94', fps: 60 },
  { id: 'Hp60', label: '1080p60', fps: 60 },
  { id: 'Hi50', label: '1080i50', fps: 25 },
  { id: 'Hi59', label: '1080i59.94', fps: 30 },
  { id: 'hp50', label: '720p50', fps: 50 },
  { id: 'hp59', label: '720p59.94', fps: 60 },
  { id: 'hp60', label: '720p60', fps: 60 }
]

export const fourCC = (s: string) => Buffer.from(s).readUInt32BE(0)

interface Playback {
  width: number
  height: number
  displayFrame(frame: Buffer): Promise<void>
  stop(): void
}

interface Macadam {
  getDeviceInfo(): { modelName?: string; displayName?: string; supportsExternalKeying?: boolean; supportsInternalKeying?: boolean }[]
  playback(opts: Record<string, unknown>): Promise<Playback>
}

let lib: Macadam | null = null
let loadError = ''
let playback: Playback | null = null
let status: DecklinkStatus = { running: false }

// macadam's messages (src/playback_promise.cc, src/macadam.cc) → what the operator should do.
const FRIENDLY: [string, string][] = [
  // The binding loads DeckLinkAPI.framework at runtime; it only exists once the drivers are installed.
  ['Unable to load DeckLinkAPI', 'Chưa cài driver Blackmagic Desktop Video (blackmagicdesign.com/support) — cài xong khởi động lại máy.'],
  ['Device index exceeds', 'Không thấy thiết bị — kiểm tra dây Thunderbolt rồi bấm "Tìm lại".'],
  ['Requested display mode is not supported', 'Thiết bị không hỗ trợ chuẩn video này — chọn chuẩn khác.'],
  ['Invalid arguments used to enable video output', 'Không bật được ngõ ra — thiết bị có thể đang bị ứng dụng khác dùng (Media Express, OBS, vMix…). Đóng ứng dụng đó rồi thử lại.'],
  ['Could not obtain the DeckLink Output', 'Thiết bị này không có ngõ ra video.'],
  ['Unable to retrieve the requested keyer', 'Thiết bị không có keyer cho chế độ này — chọn Luma Key hoặc Chroma Key.'],
  ['Failed to enable keying', 'Thiết bị không bật được keyer — chọn Luma Key hoặc Chroma Key.']
]

const message = (e: unknown) => {
  // macadam wraps errors as "In file ../src/x.cc on line N, found error: <reason>" — keep the reason.
  const msg = (e instanceof Error ? e.message : String(e)).replace(/^In file .*? on line \d+, found error: /, '')
  const friendly = FRIENDLY.find(([key]) => msg.includes(key))?.[1]
  return friendly ? tm(friendly) : msg
}

// macOS: UltraStudio / DeckLink need Blackmagic's driver extension approved by the user, else the API sees no devices.
async function driverExtension(): Promise<DecklinkInfo['driverExtension']> {
  if (process.platform !== 'darwin') return undefined
  try {
    const { stdout } = await promisify(execFile)('systemextensionsctl', ['list'], { encoding: 'utf8', timeout: 3000 })
    const lines = stdout.split('\n')
    const driver = lines.find((l) => l.includes('BlackmagicIO.DExt'))
    if (driver) return driver.includes('[activated enabled]') ? 'enabled' : driver.includes('[activated disabled]') ? 'disabled' : 'waiting'
    // The activator submits extensions one at a time: an unapproved camera extension blocks the driver request.
    const camera = lines.find((l) => l.includes('BlackmagicCameraExtension'))
    return camera && !camera.includes('[activated enabled]') ? 'camera-blocking' : 'missing'
  } catch {
    return undefined
  }
}

function native(): Macadam | null {
  if (lib || loadError) return lib
  try {
    lib = createRequire(__filename)('macadam/build/Release/macadam.node') as Macadam
  } catch (e) {
    loadError = message(e)
  }
  return lib
}

export async function decklinkInfo(): Promise<DecklinkInfo> {
  const formats = FORMATS.map(({ id, label }) => ({ id, label }))
  const m = native()
  if (!m) return { ...status, available: false, error: loadError, devices: [], formats }
  try {
    const devices = m.getDeviceInfo().map((d, index) => ({
      index,
      name: d.displayName || d.modelName || tm('Thiết bị {n}', { n: index + 1 }),
      externalKeying: !!d.supportsExternalKeying,
      internalKeying: !!d.supportsInternalKeying
    }))
    return { ...status, available: true, devices, formats, driverExtension: devices.length ? 'enabled' : await driverExtension() }
  } catch (e) {
    return { ...status, available: true, error: message(e), devices: [], formats }
  }
}

export async function openPlayback(cfg: DecklinkConfig): Promise<Playback> {
  const m = native()
  if (!m) throw new Error(loadError)
  closePlayback()
  const keying = cfg.keyMode === 'external' || cfg.keyMode === 'internal'
  try {
    playback = await m.playback({
      deviceIndex: cfg.deviceIndex,
      displayMode: fourCC(cfg.format),
      pixelFormat: fourCC('BGRA'),
      // macadam rejects isExternal unless keying is enabled — luma / chroma / full send neither.
      ...(keying && { enableKeying: true, isExternal: cfg.keyMode === 'external' })
    })
  } catch (e) {
    throw new Error(message(e))
  }
  status = { running: true }
  return playback
}

export function closePlayback(): void {
  try {
    playback?.stop()
  } catch {
    // device already gone (cable pulled) — nothing left to release
  }
  playback = null
  status = { running: false }
}

export function setDecklinkError(error: string): DecklinkStatus {
  status = { running: false, error }
  return status
}

export const decklinkStatus = () => status

// Sync output: the device keeps showing the last frame, so we only push when the page repaints.
// While a frame is in flight only the newest one is kept; older ones are dropped.
let busy = false
let pending: (() => Buffer) | null = null

export async function pushFrame(frame: () => Buffer): Promise<void> {
  if (busy) {
    pending = frame
    return
  }
  busy = true
  try {
    await playback?.displayFrame(frame())
  } catch (e) {
    console.error('[decklink] displayFrame', message(e))
  }
  busy = false
  if (pending) {
    const next = pending
    pending = null
    void pushFrame(next)
  }
}

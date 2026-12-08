import { spawn, type ChildProcessWithoutNullStreams } from 'child_process'
import { app, safeStorage } from 'electron'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs'
import { homedir } from 'os'
import { join } from 'path'
import type { StreamDestId, StreamInfo, StreamPreset, StreamStartOptions, StreamStatus } from '../../../preload'
import { getMainWindow } from '../../windows/mainWindow'
import { closeStreamWindows, openStreamWindows } from '../../windows/streamWindow'
import { tm } from '../../i18n'

/**
 * Livestream / recording orchestration. Encoded packets arrive from the encoder window and are piped to the Rust
 * sidecar `op-stream` (native/op-stream) as [u8 type][u32 BE len][payload]; it prints JSON lines on stdout.
 */

const T_CONFIG = 0
const T_VIDEO = 1
const T_AUDIO = 2
const T_STOP = 3

const PRESETS: Record<StreamPreset, { width: number; height: number; bitrate: number }> = {
  '1080p30': { width: 1920, height: 1080, bitrate: 6_000_000 },
  '720p30': { width: 1280, height: 720, bitrate: 3_500_000 },
  '480p30': { width: 854, height: 480, bitrate: 1_500_000 }
}
const FPS = 30
const ASC_HEX = '1190' // AAC-LC, 48 kHz, stereo
const DEST_URL: Record<'youtube' | 'facebook', string> = {
  youtube: 'rtmp://a.rtmp.youtube.com/live2',
  facebook: 'rtmps://live-api-s.facebook.com:443/rtmp/'
}
const IDS: StreamDestId[] = ['youtube', 'facebook', 'custom']

// ---------------------------------------------------------------- stream keys (encrypted, main process only)

type Keys = Partial<Record<StreamDestId, string>>
const keyFile = () => join(app.getPath('userData'), 'stream-keys.bin')

function loadKeys(): Keys {
  try {
    return JSON.parse(safeStorage.decryptString(readFileSync(keyFile())))
  } catch {
    return {}
  }
}

export function setKey(id: StreamDestId, key: string | null): void {
  if (!IDS.includes(id)) return
  if (!safeStorage.isEncryptionAvailable()) throw new Error(tm('Máy này không hỗ trợ mã hoá khoá luồng'))
  const keys = loadKeys()
  if (key && key.trim()) keys[id] = key.trim()
  else delete keys[id]
  writeFileSync(keyFile(), safeStorage.encryptString(JSON.stringify(keys)), { mode: 0o600 })
}

// ---------------------------------------------------------------- binary

const binaryPath = () => (app.isPackaged ? join(process.resourcesPath, 'op-stream') : join(app.getAppPath(), 'native/op-stream/target/release/op-stream'))

export function streamInfo(): StreamInfo {
  const keys = loadKeys()
  const available = existsSync(binaryPath())
  return {
    available,
    reason: available ? undefined : tm('Livestream chưa hỗ trợ trên máy này'),
    canStoreKeys: safeStorage.isEncryptionAvailable(),
    keys: { youtube: !!keys.youtube, facebook: !!keys.facebook, custom: !!keys.custom },
    defaultRecordDir: join(homedir(), 'Movies', 'OpenPresenter')
  }
}

// ---------------------------------------------------------------- state

const idle = (): StreamStatus => ({ running: false, starting: false, startedAt: null, dests: {}, recording: null })
let status: StreamStatus = idle()
let proc: ChildProcessWithoutNullStreams | null = null
let blocked = false // child's stdin is full: drop video until the next key frame
let needKey = false
let exited: Promise<void> = Promise.resolve()

export const getStatus = () => status
export const isStreaming = () => status.running || status.starting

function update(patch: Partial<StreamStatus>): void {
  status = { ...status, ...patch }
  getMainWindow()?.webContents.send('stream:status', status)
}

function handleLine(line: string): void {
  let m: Record<string, any>
  try {
    m = JSON.parse(line)
  } catch {
    return
  }
  const id = m.dest as StreamDestId
  if (m.type === 'state' && IDS.includes(id)) {
    const prev = status.dests[id]
    update({ dests: { ...status.dests, [id]: { kbps: 0, bytes: 0, dropped: 0, uptimeSec: 0, ...prev, state: m.state, message: m.message ?? undefined } } })
  } else if (m.type === 'stats' && IDS.includes(id)) {
    const prev = status.dests[id]
    update({ dests: { ...status.dests, [id]: { state: 'live', ...prev, kbps: m.kbps, bytes: m.bytes, dropped: m.dropped, uptimeSec: m.uptimeSec } } })
  } else if (m.type === 'recording' && typeof m.path === 'string') {
    update({ recording: { path: m.path, bytes: m.bytes ?? status.recording?.bytes ?? 0, error: m.error } })
  } else if (m.type === 'log' && m.level === 'error') {
    update({ error: String(m.msg) })
  }
}

function frame(type: number, ...parts: Uint8Array[]): void {
  if (!proc || proc.stdin.destroyed) return
  const len = parts.reduce((n, p) => n + p.length, 0)
  const head = Buffer.alloc(5)
  head[0] = type
  head.writeUInt32BE(len, 1)
  const ok = proc.stdin.write(Buffer.concat([head, ...parts]))
  if (!ok && !blocked) {
    blocked = needKey = true
    proc.stdin.once('drain', () => (blocked = false))
  }
}

const i64 = (n: number) => {
  const b = Buffer.alloc(8)
  b.writeBigInt64BE(BigInt(Math.round(n)))
  return b
}

// ---------------------------------------------------------------- start / stop

const timestamp = () => new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15)

export async function startStream(o: StreamStartOptions): Promise<StreamStatus> {
  if (isStreaming()) return status
  const info = streamInfo()
  if (!info.available) return update({ error: info.reason }), status
  const preset = PRESETS[o?.preset]
  if (!preset) return update({ error: tm('Cấu hình không hợp lệ') }), status
  const keys = loadKeys()

  const destinations: { id: StreamDestId; url: string; key: string }[] = []
  for (const d of o.dests ?? []) {
    if (!IDS.includes(d.id) || destinations.some((x) => x.id === d.id)) continue
    const url = d.id === 'custom' ? String(d.url ?? '').trim() : DEST_URL[d.id]
    if (!/^rtmps?:\/\//.test(url)) return update({ error: tm('URL máy chủ tuỳ chỉnh phải bắt đầu bằng rtmp:// hoặc rtmps://') }), status
    const key = keys[d.id] ?? ''
    if (!key && d.id !== 'custom') return update({ error: tm('Chưa nhập khoá luồng cho {name}', { name: d.id === 'youtube' ? 'YouTube' : 'Facebook' }) }), status
    destinations.push({ id: d.id, url, key })
  }
  let record: { path: string } | undefined
  if (o.record?.dir) {
    try {
      mkdirSync(o.record.dir, { recursive: true })
    } catch (e) {
      return update({ error: tm('Không tạo được thư mục ghi hình: {err}', { err: e instanceof Error ? e.message : String(e) }) }), status
    }
    record = { path: join(o.record.dir, `OpenPresenter-${timestamp()}.mp4`) }
  }
  if (!destinations.length && !record) return update({ error: tm('Bật ít nhất một nơi phát hoặc ghi hình') }), status

  status = { ...idle(), starting: true }
  update({})
  blocked = needKey = false

  const child = spawn(binaryPath(), [], { stdio: ['pipe', 'pipe', 'pipe'] })
  proc = child
  let buf = ''
  child.stdout.on('data', (d: Buffer) => {
    buf += d.toString('utf8')
    let nl: number
    while ((nl = buf.indexOf('\n')) >= 0) {
      handleLine(buf.slice(0, nl))
      buf = buf.slice(nl + 1)
    }
  })
  child.stderr.on('data', () => {}) // never echoed: keep logs free of anything URL-like
  child.stdin.on('error', () => {})
  exited = new Promise((resolve) => {
    child.once('exit', () => {
      if (proc === child) proc = null
      resolve()
      // Unexpected end while on air.
      if (status.running) void stopStream(tm('Bộ phát đã dừng bất ngờ'))
    })
  })
  child.once('error', (e) => void stopStream(tm('Không chạy được bộ phát: {err}', { err: e.message })))

  frame(T_CONFIG, Buffer.from(JSON.stringify({
    destinations,
    record,
    video: { width: preset.width, height: preset.height, fps: FPS },
    audio: { sampleRate: 48000, channels: 2, ascHex: ASC_HEX }
  })))

  try {
    await openStreamWindows(
      { width: preset.width, height: preset.height, fps: FPS, videoBitrate: preset.bitrate, audioDevice: o.audioDevice ?? null },
      {
        onVideo: (pts, key, data) => {
          if (blocked && !key) needKey = true
          if (needKey && !key) return
          if (key) needKey = false
          frame(T_VIDEO, i64(pts), Buffer.from([key ? 1 : 0]), data)
        },
        onAudio: (pts, data) => frame(T_AUDIO, i64(pts), data),
        onWarning: (msg) => update({ warning: msg })
      }
    )
  } catch (e) {
    await stopStream(e instanceof Error ? e.message : String(e))
    return status
  }
  update({ running: true, starting: false, startedAt: Date.now() })
  return status
}

let stopping: Promise<StreamStatus> | null = null

export function stopStream(error?: string): Promise<StreamStatus> {
  if (stopping) return stopping
  if (!proc && !status.running && !status.starting) return Promise.resolve(status)
  stopping = (async () => {
    await closeStreamWindows() // encoder flushes first, so the tail of the stream is not lost
    const child = proc
    if (child) {
      frame(T_STOP)
      child.stdin.end()
      const killer = setTimeout(() => child.kill('SIGKILL'), 15000)
      await exited
      clearTimeout(killer)
    }
    const last = status
    status = { ...idle(), recording: last.recording, error: error ?? last.error }
    update({})
    stopping = null
    return status
  })()
  return stopping
}

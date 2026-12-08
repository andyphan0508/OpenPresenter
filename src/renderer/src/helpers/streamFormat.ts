import { tk } from '../i18n'
import type { StreamDestId, StreamDestState, StreamPreset } from '../api/stream'

export const DEST_LABEL: Record<StreamDestId, string> = { youtube: 'YouTube', facebook: 'Facebook', custom: tk('Tùy chỉnh (RTMP)') }

export const PRESETS: { id: StreamPreset; label: string; hint: string }[] = [
  { id: '1080p30', label: '1080p', hint: tk('30 khung/giây · 6000 kbps') },
  { id: '720p30', label: '720p', hint: tk('30 khung/giây · 3500 kbps') },
  { id: '480p30', label: '480p', hint: tk('30 khung/giây · 1500 kbps') }
]

// Dot colour + wording per destination state.
export const STATE_VIEW: Record<StreamDestState | 'idle', { text: string; dot: string }> = {
  idle: { text: tk('Chưa phát'), dot: 'bg-faint' },
  connecting: { text: tk('Đang kết nối…'), dot: 'bg-live animate-pulse' },
  live: { text: tk('Đang phát'), dot: 'bg-ok' },
  reconnecting: { text: tk('Mất kết nối — đang thử lại'), dot: 'bg-live animate-pulse' },
  error: { text: tk('Lỗi'), dot: 'bg-danger' },
  stopped: { text: tk('Đã dừng'), dot: 'bg-faint' }
}

export function formatElapsed(sec: number): string {
  const s = Math.max(0, Math.floor(sec))
  const p = (n: number) => String(n).padStart(2, '0')
  const h = Math.floor(s / 3600)
  return h ? `${h}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}` : `${p(Math.floor(s / 60))}:${p(s % 60)}`
}

export function formatBytes(n: number): string {
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`
  if (n < 1024 ** 3) return `${(n / 1024 ** 2).toFixed(1)} MB`
  return `${(n / 1024 ** 3).toFixed(2)} GB`
}

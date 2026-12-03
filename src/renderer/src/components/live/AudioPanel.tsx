import { CaretDown, CaretRight, Pause, Play, Repeat, RepeatOnce, SkipBack, SkipForward, SpeakerHigh, Stop } from '@phosphor-icons/react'
import { useState } from 'react'
import { formatSeconds } from '../../helpers/timer'
import { audioElement } from '../../hooks/useAudioPlayer'
import { useVideoProgress } from '../../hooks/useVideoProgress'
import { useStore } from '../../store'
import type { AudioPlaylist } from '../../types'
import { IconButton } from '../ui/IconButton'
import { AudioPlaylistBar } from './AudioPlaylistBar'
import { AudioTrackList } from './AudioTrackList'

const KEY = 'op-audio-panel'
const load = (): { open: boolean; height: number } => {
  try {
    return { open: true, height: 240, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }
  } catch {
    return { open: true, height: 240 }
  }
}

const STATUS = {
  playing: { text: 'Đang phát', mark: '●', color: 'text-live' },
  paused: { text: 'Tạm dừng', mark: '❚❚', color: 'text-select' },
  stopped: { text: 'Đã dừng', mark: '■', color: 'text-muted' }
} as const

// ⏮ ⏯ ⏹ ⏭ + repeat: acts on the one shared player (liveAudioId) and its queue.
function Transport({ selected, paused, withRepeat }: { selected: AudioPlaylist | undefined; paused: boolean; withRepeat?: boolean }) {
  const live = useStore((s) => !!s.liveAudioId)
  const hasList = useStore((s) => !!(s.audioQueue ?? s.audioResume))
  const repeat = useStore((s) => s.settings.audioRepeat)
  const audio = audioElement()
  const toggle = () => {
    const s = useStore.getState()
    if (!s.liveAudioId) return s.resumeAudio(selected?.id) // ▶ after a stop / cue: back to the playlist's track
    if (audio.paused) audio.play().catch(() => {})
    else audio.pause()
  }
  const nextRepeat = repeat === 'off' ? 'all' : repeat === 'all' ? 'one' : 'off'
  const playing = live && !paused
  return (
    <div className="flex items-center gap-0.5">
      <IconButton size="sm" label="Bài trước" disabled={!hasList} icon={<SkipBack size={14} weight="fill" />} onClick={() => useStore.getState().stepAudio(-1, audio.currentTime)} />
      <IconButton size="sm" label={playing ? 'Tạm dừng' : 'Phát'} disabled={!live && !hasList && !selected?.items.length} icon={playing ? <Pause size={14} weight="fill" /> : <Play size={14} weight="fill" />} onClick={toggle} />
      <IconButton size="sm" label="Dừng (làm mờ dần)" tone="danger" disabled={!live} icon={<Stop size={14} weight="fill" />} onClick={() => useStore.getState().clear('audio')} />
      <IconButton size="sm" label="Bài tiếp" disabled={!hasList} icon={<SkipForward size={14} weight="fill" />} onClick={() => useStore.getState().stepAudio(1)} />
      {withRepeat && (
        <IconButton
          size="sm"
          label={repeat === 'off' ? 'Lặp: tắt' : repeat === 'all' ? 'Lặp cả playlist' : 'Lặp một bài'}
          active={repeat !== 'off'}
          icon={repeat === 'one' ? <RepeatOnce size={14} /> : <Repeat size={14} />}
          onClick={() => useStore.getState().updateSettings({ audioRepeat: nextRepeat })}
        />
      )}
    </div>
  )
}

// Audio player under the preview: status, now playing, transport, playlists. Collapsed = one-line mini player.
// Independent of video: it only touches liveAudioId and the audio element.
export function AudioPanel() {
  const [ui, setUi] = useState(load)
  const [sel, setSel] = useState<string | null>(null)
  const playlists = useStore((s) => s.audioPlaylists)
  const item = useStore((s) => s.media.find((m) => m.id === s.liveAudioId && m.type === 'audio'))
  const queue = useStore((s) => s.audioQueue)
  const volume = useStore((s) => s.settings.audioVolume)
  const audio = audioElement()
  const progress = useVideoProgress(audio)!
  // Stopped: the element keeps its last position, but the panel shows an empty track.
  const { time, duration, paused } = item ? progress : { time: 0, duration: 0, paused: true }
  const selected = playlists.find((p) => p.id === sel) ?? playlists.find((p) => p.id === queue?.playlistId) ?? playlists[0]
  const playingList = playlists.find((p) => p.id === queue?.playlistId)
  const status = !item ? 'stopped' : paused ? 'paused' : 'playing'
  const st = STATUS[status]
  const set = (patch: Partial<typeof ui>) => {
    const next = { ...ui, ...patch }
    setUi(next)
    localStorage.setItem(KEY, JSON.stringify(next))
  }
  const resize = (e: React.PointerEvent) => {
    const y0 = e.clientY
    const h0 = ui.height
    const move = (m: PointerEvent) => set({ height: Math.max(140, Math.min(600, h0 + m.clientY - y0)) })
    const up = () => (window.removeEventListener('pointermove', move), window.removeEventListener('pointerup', up))
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }
  const track = playingList && queue ? `${queue.index + 1}/${playingList.items.length}` : null

  return (
    <section aria-label="Âm thanh" className="border-b border-line">
      <div className="flex items-center gap-1 px-2 py-1.5">
        <button type="button" aria-expanded={ui.open} aria-label={ui.open ? 'Thu gọn Âm thanh' : 'Mở Âm thanh'} onClick={() => set({ open: !ui.open })} className="flex cursor-pointer items-center gap-1 rounded px-1 text-fg-2 hover:text-fg">
          {ui.open ? <CaretDown size={12} weight="bold" /> : <CaretRight size={12} weight="bold" />}
          <h2 className="panel-title">Âm thanh</h2>
        </button>
        {!ui.open && (
          <>
            <span className={`flex-shrink-0 text-2xs ${st.color}`} title={st.text}>{st.mark}</span>
            <span className="min-w-0 flex-1 truncate text-2xs text-fg-2">{item?.name ?? st.text}</span>
            <Transport selected={selected} paused={paused} />
          </>
        )}
        {ui.open && (
          <span className={`ml-auto flex items-center gap-1 text-2xs font-semibold ${st.color}`} role="status">
            <span aria-hidden>{st.mark}</span>
            {st.text}
          </span>
        )}
      </div>

      {ui.open && (
        <div className="flex flex-col" style={{ height: ui.height }}>
          <div className="px-3">
            <div className="flex items-baseline gap-2 text-xs">
              <span className={`min-w-0 flex-1 truncate font-medium ${item ? 'text-fg' : 'text-muted'}`} title={item?.name}>{item?.name ?? 'Chưa phát bài nào'}</span>
              {track && <span className="flex-shrink-0 font-mono text-2xs text-muted">{track}</span>}
            </div>
            {playingList && item && <div className="truncate text-2xs text-muted">{playingList.name}</div>}
            <div className="flex items-center gap-1.5 pt-1">
              <span className="w-9 text-right font-mono text-2xs tabular-nums text-fg-2">{formatSeconds(time)}</span>
              <input type="range" aria-label="Vị trí âm thanh" disabled={!item} min={0} max={duration} step={0.1} value={Math.min(time, duration)} onChange={(e) => (audio.currentTime = +e.target.value)} className="min-w-0 flex-1 accent-live" />
              <span className="w-10 font-mono text-2xs tabular-nums text-live" title="Thời gian còn lại">-{formatSeconds(Math.max(0, duration - time))}</span>
            </div>
            <div className="flex items-center gap-1 pt-0.5">
              <Transport selected={selected} paused={paused} withRepeat />
              <span className="flex-1" />
              <SpeakerHigh size={13} className="flex-shrink-0 text-fg-2" />
              <input type="range" aria-label="Âm lượng" min={0} max={1} step={0.01} value={volume} onChange={(e) => useStore.getState().updateSettings({ audioVolume: +e.target.value })} className="w-16 accent-live" />
            </div>
          </div>
          <AudioPlaylistBar playlists={playlists} selected={selected} onSelect={setSel} />
          {selected ? (
            <AudioTrackList playlist={selected} playing={status === 'playing'} />
          ) : (
            <Hint text="Tạo playlist (+) rồi kéo bài âm thanh từ Thư viện media vào đây." />
          )}
          <div role="separator" aria-orientation="horizontal" aria-label="Kéo để đổi chiều cao" onPointerDown={resize} className="h-1.5 flex-shrink-0 cursor-row-resize border-t border-line hover:bg-raised" />
        </div>
      )}
    </section>
  )
}

const Hint = ({ text }: { text: string }) => <p className="flex min-h-0 flex-1 items-center justify-center px-4 text-center text-2xs text-muted">{text}</p>

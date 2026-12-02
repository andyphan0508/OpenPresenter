import { MusicNotes, Pause, Play, Repeat, SkipBack, SpeakerHigh, Stop } from '@phosphor-icons/react'
import { formatSeconds } from '../../helpers/timer'
import { audioElement } from '../../hooks/useAudioPlayer'
import { useVideoProgress } from '../../hooks/useVideoProgress'
import { useStore } from '../../store'
import { commitStep } from '../../store/history'
import { IconButton } from '../ui/IconButton'

// Compact transport of the live audio layer; only mounted while a track is live.
export function AudioTransport() {
  const item = useStore((s) => s.media.find((m) => m.id === s.liveAudioId && m.type === 'audio'))
  const volume = useStore((s) => s.settings.audioVolume)
  const audio = audioElement()
  const { time, duration, paused } = useVideoProgress(audio)!
  if (!item) return null

  return (
    <div className="px-3 pt-2">
      <div className="flex items-center gap-1.5 text-2xs text-fg-2">
        <MusicNotes size={13} className="flex-shrink-0 text-live" />
        <span className="min-w-0 flex-1 truncate" title={item.name}>{item.name}</span>
        <SpeakerHigh size={13} className="flex-shrink-0" />
        <input
          type="range"
          aria-label="Âm lượng"
          min={0}
          max={1}
          step={0.01}
          value={volume}
          onChange={(e) => useStore.getState().updateSettings({ audioVolume: +e.target.value })}
          className="w-16 accent-live"
        />
      </div>
      <div className="flex items-center gap-1 pt-1">
        <IconButton size="sm" label={paused ? 'Phát' : 'Tạm dừng'} icon={paused ? <Play size={14} weight="fill" /> : <Pause size={14} weight="fill" />} onClick={() => (paused ? audio.play().catch(() => {}) : audio.pause())} />
        <IconButton
          size="sm"
          label="Phát lại từ đầu"
          icon={<SkipBack size={14} weight="fill" />}
          onClick={() => {
            audio.currentTime = 0
            audio.play().catch(() => {})
          }}
        />
        <span className="w-10 text-right font-mono text-2xs tabular-nums text-fg-2">{formatSeconds(time)}</span>
        <input type="range" aria-label="Vị trí âm thanh" min={0} max={duration} step={0.1} value={Math.min(time, duration)} onChange={(e) => (audio.currentTime = +e.target.value)} className="min-w-0 flex-1 accent-live" />
        <span className="w-11 font-mono text-2xs tabular-nums text-live" title="Thời gian còn lại">
          -{formatSeconds(Math.max(0, duration - time))}
        </span>
        <IconButton
          size="sm"
          label="Lặp lại âm thanh"
          active={item.loop === true}
          icon={<Repeat size={14} />}
          onClick={() => {
            commitStep()
            useStore.getState().updateMedia(item.id, { loop: item.loop !== true })
          }}
        />
        <IconButton size="sm" label="Dừng âm thanh" tone="danger" icon={<Stop size={14} weight="fill" />} onClick={() => useStore.getState().clear('audio')} />
      </div>
    </div>
  )
}

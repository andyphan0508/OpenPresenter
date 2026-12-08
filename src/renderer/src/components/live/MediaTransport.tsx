import { Pause, Play, Repeat, SkipBack } from '@phosphor-icons/react'
import { liveVideoSource, toggleLiveLoop } from '../../helpers/liveVideo'
import { formatSeconds } from '../../helpers/timer'
import { useVideoProgress } from '../../hooks/useVideoProgress'
import { useShallow } from 'zustand/react/shallow'
import { useStore } from '../../store'
import { commitStep } from '../../store/history'
import { IconButton } from '../ui/IconButton'
import { t } from '../../i18n'

// ProPresenter-style transport for the live video: play/pause, restart, scrubber, elapsed and remaining time.
export function MediaTransport({ video }: { video: HTMLVideoElement | null }) {
  const progress = useVideoProgress(video)
  const source = useStore(useShallow(liveVideoSource))
  if (!video || !progress) return null
  const { time, duration, paused } = progress

  return (
    <div className="flex items-center gap-1 px-3 pt-2">
      <IconButton
        size="sm"
        label={paused ? t('Phát') : t('Tạm dừng')}
        icon={paused ? <Play size={14} weight="fill" /> : <Pause size={14} weight="fill" />}
        onClick={() => (paused ? video.play().catch(() => {}) : video.pause())}
      />
      <IconButton
        size="sm"
        label={t('Phát lại từ đầu')}
        icon={<SkipBack size={14} weight="fill" />}
        onClick={() => {
          video.currentTime = 0
          video.play().catch(() => {})
        }}
      />
      <span className="w-10 text-right font-mono text-2xs tabular-nums text-fg-2">{formatSeconds(time)}</span>
      <input
        type="range"
        aria-label={t('Vị trí video')}
        min={0}
        max={duration}
        step={0.1}
        value={Math.min(time, duration)}
        onChange={(e) => (video.currentTime = +e.target.value)}
        className="min-w-0 flex-1 accent-live"
      />
      <span className="w-11 font-mono text-2xs tabular-nums text-live" title={t('Thời gian còn lại')}>
        -{formatSeconds(Math.max(0, duration - time))}
      </span>
      {source && (
        <IconButton
          size="sm"
          label={source.kind === 'theme' ? t('Lặp lại video (mọi slide dùng theme này)') : t('Lặp lại video')}
          active={source.loop}
          icon={<Repeat size={14} />}
          onClick={() => {
            commitStep()
            const loop = toggleLiveLoop(useStore.getState, useStore.setState)
            if (loop !== null) {
              video.loop = loop // the master follows at once; outputs get it with the next payload
              if (loop && video.ended) video.play().catch(() => {})
            }
          }}
        />
      )}
    </div>
  )
}

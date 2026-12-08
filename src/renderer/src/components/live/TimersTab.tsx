import { ArrowCounterClockwise, Pause, Play, Plus, Trash } from '@phosphor-icons/react'
import { formatSeconds, timerSeconds } from '../../helpers/timer'
import { useClock } from '../../hooks/useClock'
import { useStore } from '../../store'
import type { Timer } from '../../types'
import { Button } from '../ui/Button'
import { IconButton } from '../ui/IconButton'
import { t, tk } from '../../i18n'

const MODES: { id: Timer['mode']; label: string }[] = [
  { id: 'countdown', label: tk('Đếm ngược') },
  { id: 'toTime', label: tk('Đến giờ') },
  { id: 'elapsed', label: tk('Đếm lên') }
]

const toMinSec = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`
const fromMinSec = (v: string) => {
  const [m, s] = v.split(':').map((x) => parseInt(x, 10) || 0)
  return m * 60 + s
}

// Timers: countdowns shown on the stage display and inside messages via {timer}.
export function TimersTab() {
  const timers = useStore((s) => s.timers)
  const { addTimer, updateTimer, deleteTimer, timerCommand } = useStore.getState()
  const now = useClock(500)

  return (
    <div className="space-y-2 p-3">
      {timers.map((tm) => {
        const sec = timerSeconds(tm, now)
        return (
          <div key={tm.id} className="space-y-2 rounded-md border border-line bg-surface p-2.5">
            <div className="flex items-center gap-1.5">
              <input aria-label={t('Tên hẹn giờ')} value={tm.name} onChange={(e) => updateTimer(tm.id, { name: e.target.value })} className="input h-7 py-0" />
              <IconButton size="sm" tone="danger" label={t('Xóa hẹn giờ')} icon={<Trash size={13} />} onClick={() => confirm(t('Xóa hẹn giờ “{name}”?', { name: tm.name })) && deleteTimer(tm.id)} />
            </div>
            <div className="flex items-center gap-1.5">
              <select aria-label={t('Kiểu')} value={tm.mode} onChange={(e) => updateTimer(tm.id, { mode: e.target.value as Timer['mode'] })} className="input h-7 flex-1 py-0 text-xs">
                {MODES.map((m) => (
                  <option key={m.id} value={m.id}>{t(m.label)}</option>
                ))}
              </select>
              {tm.mode === 'countdown' && (
                <input
                  aria-label={t('Thời lượng (phút:giây)')}
                  defaultValue={toMinSec(tm.durationSec)}
                  onBlur={(e) => updateTimer(tm.id, { durationSec: fromMinSec(e.target.value) })}
                  className="input h-7 w-20 py-0 font-mono text-xs"
                />
              )}
              {tm.mode === 'toTime' && (
                <input type="time" aria-label={t('Đến lúc')} value={tm.targetTime} onChange={(e) => updateTimer(tm.id, { targetTime: e.target.value })} className="input h-7 w-24 py-0 text-xs" />
              )}
            </div>
            <div className="flex items-center justify-between">
              <span className={`font-mono text-2xl font-semibold ${sec < 0 ? 'text-danger' : tm.running ? 'text-fg' : 'text-fg-2'}`}>{formatSeconds(sec)}</span>
              <div className="flex gap-1">
                {tm.running ? (
                  <IconButton label={t('Tạm dừng')} icon={<Pause size={16} weight="fill" />} onClick={() => timerCommand(tm.id, 'pause')} />
                ) : (
                  <IconButton label={t('Bắt đầu')} icon={<Play size={16} weight="fill" />} onClick={() => timerCommand(tm.id, 'start')} />
                )}
                <IconButton label={t('Đặt lại')} icon={<ArrowCounterClockwise size={16} />} onClick={() => timerCommand(tm.id, 'reset')} />
              </div>
            </div>
          </div>
        )
      })}
      <Button size="sm" variant="ghost" icon={<Plus size={13} />} onClick={addTimer}>
        {t('Thêm hẹn giờ')}
      </Button>
    </div>
  )
}

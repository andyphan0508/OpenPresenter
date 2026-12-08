import { CaretLeft, CaretRight } from '@phosphor-icons/react'
import { messageText } from '../../helpers/timer'
import { useClock } from '../../hooks/useClock'
import { runShowCommand } from '../../store/commands'
import type { OutputPayload } from '../../types'
import { LiveFrame } from '../output/LiveFrame'
import { IconButton } from '../ui/IconButton'
import { t } from '../../i18n'

// Exactly what the audience sees (same payload as the output window). Its video is the master: it plays the
// audio (even with no output window open) and the output windows follow its clock (see LivePanel).
// Mounted once, in LivePanel only.
export function PreviewPanel({ payload, outputOpen, onVideo }: { payload: OutputPayload; outputOpen: boolean; onVideo: (v: HTMLVideoElement | null) => void }) {
  const now = useClock()
  const message = payload.message && payload.message.target !== 'stage' ? messageText(payload.message, payload.timers, now) : null

  return (
    <div className="min-w-0 flex-1">
      <div className="aspect-video overflow-hidden rounded-md ring-1 ring-line-strong">
        <LiveFrame payload={payload} message={message} master onVideo={onVideo} />
      </div>
      <div className="flex items-center justify-between pt-1.5">
        <IconButton size="sm" label={t('Slide trước (←)')} icon={<CaretLeft size={14} weight="bold" />} onClick={() => runShowCommand({ type: 'prev' })} />
        <span className="flex min-w-0 items-center gap-1.5 text-2xs font-semibold">
          <span className="truncate text-fg-2">{t('Màn hình khán phòng')}</span>
          <span className={`flex flex-shrink-0 items-center gap-1 ${outputOpen ? 'text-live' : 'text-muted'}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${outputOpen ? 'bg-live' : 'bg-faint'}`} />
            {outputOpen ? t('ĐANG XUẤT') : t('CHƯA BẬT')}
          </span>
        </span>
        <IconButton size="sm" label={t('Slide kế (→)')} icon={<CaretRight size={14} weight="bold" />} onClick={() => runShowCommand({ type: 'next' })} />
      </div>
    </div>
  )
}

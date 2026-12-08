import { Broadcast } from '@phosphor-icons/react'
import { useState } from 'react'
import { formatElapsed } from '../../helpers/streamFormat'
import { useStream } from '../../hooks/useStream'
import { ToolButton } from '../layout/ToolButton'
import { LivestreamDialog } from './LivestreamDialog'
import { t } from '../../i18n'

// Toolbar button "Live"; while on air the label becomes the elapsed time, with a pulsing red dot. Click opens the dialog (owned here).
export function LiveButton() {
  const { status, elapsedSec } = useStream()
  const [open, setOpen] = useState(false)
  const onAir = status.running
  const label = onAir ? t('Đang phát trực tiếp, {time}', { time: formatElapsed(elapsedSec) }) : t('Phát trực tiếp & ghi hình')

  return (
    <>
      <ToolButton
        label={onAir ? formatElapsed(elapsedSec) : t('Live')}
        title={label}
        active={open}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        icon={
          <span className="relative block">
            <Broadcast size={20} className={onAir ? 'text-danger' : undefined} />
            {onAir && <span aria-hidden className="absolute -right-1.5 -top-1 h-2 w-2 animate-pulse rounded-full bg-danger ring-2 ring-chrome" />}
          </span>
        }
      />
      {open && <LivestreamDialog onClose={() => setOpen(false)} />}
    </>
  )
}

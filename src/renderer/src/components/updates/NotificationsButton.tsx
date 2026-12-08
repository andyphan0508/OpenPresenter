import { Bell } from '@phosphor-icons/react'
import { useEffect, useRef, useState } from 'react'
import { onMenuAction } from '../../api/menu'
import { useUpdates } from '../../hooks/useUpdates'
import { ToolButton } from '../layout/ToolButton'
import { t } from '../../i18n'
import { NotificationsPopover } from './NotificationsPopover'

// Toolbar button "Thông báo" (icon over label). Red dot = a newer version exists.
export function NotificationsButton() {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const dot = useUpdates((s) => s.status === 'available' || s.status === 'downloading' || s.status === 'downloaded')

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  // Menu › Kiểm tra cập nhật… opens this popover to show the result.
  useEffect(() => onMenuAction((id) => id === 'check-updates' && setOpen(true)), [])

  return (
    <div ref={ref} className="no-drag relative flex-shrink-0">
      <ToolButton
        label={t('Thông báo')}
        title={dot ? t('Có bản cập nhật mới') : t('Thông báo')}
        active={open}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        icon={
          <span className="relative block">
            <Bell size={20} />
            {dot && <span aria-hidden className="absolute -right-1.5 -top-1 h-2 w-2 rounded-full bg-danger ring-2 ring-chrome" />}
          </span>
        }
      />
      {open && (
        <div className="absolute right-0 top-full z-50 mt-1">
          <NotificationsPopover />
        </div>
      )}
    </div>
  )
}

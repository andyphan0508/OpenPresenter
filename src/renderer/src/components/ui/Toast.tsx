import { ArrowCounterClockwise, X } from '@phosphor-icons/react'
import { useEffect } from 'react'
import { t } from '../../i18n'
import { useStore } from '../../store'
import { undo } from '../../store/history'

const SHOW_MS = 5000

// Brief confirmation after a bulk edit, with one-click undo. Bottom center, auto-hides.
export function Toast() {
  const toast = useStore((s) => s.toast)
  const dismiss = useStore((s) => s.dismissToast)

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(dismiss, SHOW_MS)
    return () => clearTimeout(timer)
  }, [toast, dismiss])

  if (!toast) return null
  return (
    <div
      role="status"
      aria-live="polite"
      className="op-toast-in fixed bottom-12 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-lg border border-line-strong bg-raised px-4 py-2 text-[13px] text-fg shadow-2xl"
    >
      <span>{toast.text}</span>
      {toast.undoable && (
        <button
          type="button"
          onClick={() => {
            undo()
            dismiss()
          }}
          className="flex items-center gap-1 rounded px-2 py-0.5 font-medium text-select cursor-pointer hover:bg-select/15"
        >
          <ArrowCounterClockwise size={14} /> {t('Hoàn tác')} <kbd className="text-2xs text-muted">⌘Z</kbd>
        </button>
      )}
      <button type="button" aria-label={t('Đóng thông báo')} onClick={dismiss} className="text-muted cursor-pointer hover:text-fg">
        <X size={14} />
      </button>
    </div>
  )
}

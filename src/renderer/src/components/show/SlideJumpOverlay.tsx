import { useStore } from '../../store'
import { t } from '../../i18n'

// Shows the slide number being typed (Show mode): Enter jumps, Esc cancels, closes by itself after 2 s.
export function SlideJumpOverlay() {
  const digits = useStore((s) => s.slideJump)
  if (!digits) return null
  return (
    <div
      role="status"
      aria-live="assertive"
      className="pointer-events-none fixed left-1/2 top-20 z-50 flex -translate-x-1/2 items-center gap-3 rounded-xl border border-select bg-panel px-5 py-3 shadow-2xl"
    >
      <span className="text-xs text-muted">{t('Đến slide')}</span>
      <span className="min-w-[2ch] font-mono text-3xl font-bold text-fg">{digits}</span>
      <span className="text-2xs text-muted">{t('Enter để chiếu · Esc hủy')}</span>
    </div>
  )
}

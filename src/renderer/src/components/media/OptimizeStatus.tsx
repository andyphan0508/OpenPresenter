import { Gauge, X } from '@phosphor-icons/react'
import { t } from '../../i18n'
import { cancelOptimization, useOptimizer } from '../../hooks/videoOptimizer'

// Floating progress of the video optimizer (bottom left, out of the way of the Toast). Never blocks the UI.
export function OptimizeStatus() {
  const current = useOptimizer((s) => s.current)
  const waiting = useOptimizer((s) => s.queue.length)
  if (!current) return null
  const pct = Math.round(current.fraction * 100)
  return (
    <div role="status" aria-live="off" className="fixed bottom-12 left-3 z-50 w-64 rounded-lg border border-line-strong bg-raised px-3 py-2 text-xs text-fg shadow-2xl">
      <div className="flex items-center gap-2">
        <Gauge size={14} className="shrink-0 text-select" />
        <span className="truncate">
          {t('Đang tối ưu “{name}” {pct}%', { name: current.name, pct })}
        </span>
        <button type="button" aria-label={t('Hủy tối ưu')} title={t('Hủy')} onClick={cancelOptimization} className="ml-auto shrink-0 cursor-pointer text-muted hover:text-fg">
          <X size={14} />
        </button>
      </div>
      <div className="mt-1.5 h-1 overflow-hidden rounded bg-surface">
        <div className="h-full bg-select transition-[width] duration-300" style={{ width: `${pct}%` }} />
      </div>
      {waiting > 0 && <p className="mt-1 text-2xs text-muted">{t('Còn {n} video trong hàng đợi', { n: waiting })}</p>}
    </div>
  )
}

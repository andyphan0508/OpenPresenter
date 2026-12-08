import { t } from '../../i18n'
import { useClock } from '../../hooks/useClock'
import { useCurrentPresentation, useLivePresentation, useLiveSlide } from '../../hooks/useSelectors'

// Slim bottom bar: what is live, and the clock.
export function StatusBar() {
  const now = useClock()
  const pres = useLivePresentation()
  const open = useCurrentPresentation()
  const live = useLiveSlide()
  const liveIndex = live && pres ? pres.slides.indexOf(live) + 1 : 0

  return (
    <footer className="flex h-7 flex-shrink-0 items-center justify-between gap-4 border-t border-line-strong bg-chrome px-3 text-xs text-muted">
      <div className="flex min-w-0 items-center gap-2" role="status">
        {live ? (
          <>
            <span className="h-1.5 w-1.5 flex-shrink-0 rounded-full bg-live" />
            <span className="truncate">
              LIVE {liveIndex}/{pres?.slides.length} · {live.group?.title ?? 'Slide'} {live.label ? `· ${live.label}` : ''}
              {pres && open && pres.id !== open.id ? ` ${t('— đang chiếu “{name}”', { name: pres.name })}` : ''}
            </span>
          </>
        ) : (
          <span>{t('Không có slide đang chiếu')}</span>
        )}
      </div>
      <span className="font-mono text-fg-2">{new Date(now).toLocaleTimeString(t('vi-VN'))}</span>
    </footer>
  )
}

import { HOT_KEYS } from '../../helpers/hotKeys'
import { useStore } from '../../store'
import { commitStep } from '../../store/history'
import type { Slide } from '../../types'
import { t } from '../../i18n'

// Pick the a–z hot key of one slide. A letter already used in the same item moves to this slide.
export function HotKeySelect({ presId, slide, id, className = '' }: { presId: string; slide: Slide; id?: string; className?: string }) {
  return (
    <select
      id={id}
      aria-label={t('Phím tắt của slide (a–z)')}
      title={t('Bấm phím này ở chế độ Trình chiếu để chiếu ngay slide')}
      value={slide.hotKey ?? ''}
      onChange={(e) => {
        commitStep()
        useStore.getState().setSlideHotKey(presId, slide.id, e.target.value || undefined)
      }}
      className={`input ${className}`}
    >
      <option value="">{t('Không có phím')}</option>
      {HOT_KEYS.map((k) => (
        <option key={k} value={k}>
          {t('Phím {k}', { k: k.toUpperCase() })}
        </option>
      ))}
    </select>
  )
}

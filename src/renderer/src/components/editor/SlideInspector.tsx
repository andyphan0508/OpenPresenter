import { useStore } from '../../store'
import type { Slide, SlideTransition } from '../../types'
import { HotKeySelect } from '../show/HotKeySelect'
import { Field } from '../ui/Field'
import { Tabs } from '../ui/Tabs'
import { t, tk } from '../../i18n'

const TRANSITIONS: { id: SlideTransition; label: string }[] = [
  { id: 'none', label: tk('Cắt') },
  { id: 'fade', label: tk('Mờ dần') },
  { id: 'slide', label: tk('Đẩy') },
  { id: 'zoom', label: tk('Phóng') }
]

export function SlideInspector({ presId, slide }: { presId: string; slide: Slide }) {
  const { updateSlide, setAllTransitions } = useStore.getState()
  return (
    <div className="space-y-4">
      <Field label={t('Nhãn slide')} hint={t('Hiện trên thanh màu dưới ô slide và màn hình sân khấu.')}>
        {(id) => <input id={id} value={slide.label ?? ''} onChange={(e) => updateSlide(presId, slide.id, { label: e.target.value || undefined })} className="input" />}
      </Field>
      <Field label={t('Phím tắt (A–Z)')} hint={t('Ở chế độ Trình chiếu, bấm phím này để chiếu ngay slide (trong bài đang chiếu).')}>
        {(id) => <HotKeySelect id={id} presId={presId} slide={slide} />}
      </Field>
      <div>
        <span className="label">{t('Chuyển cảnh')}</span>
        <Tabs
          variant="segmented"
          value={slide.transition}
          onChange={(transition) => updateSlide(presId, slide.id, { transition })}
          tabs={TRANSITIONS.map((x) => ({ ...x, label: t(x.label) }))}
        />
        <button type="button" onClick={() => setAllTransitions(presId, slide.transition)} className="mt-1.5 cursor-pointer text-2xs text-select hover:underline">
          {t('Áp dụng cho mọi slide trong buổi nhóm')}
        </button>
      </div>
      <Field label={t('Ghi chú')}>
        {(id) => (
          <textarea id={id} rows={5} value={slide.notes} onChange={(e) => updateSlide(presId, slide.id, { notes: e.target.value })} placeholder={t('Ghi chú cho người điều khiển…')} className="input resize-y" />
        )}
      </Field>
    </div>
  )
}

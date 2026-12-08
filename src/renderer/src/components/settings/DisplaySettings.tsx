import { t } from '../../i18n'
import { useStore } from '../../store'
import type { OutputSettings } from '../../types'
import { ColorInput, Field } from '../ui/Field'

export function DisplaySettings() {
  const output = useStore((s) => s.outputSettings)
  const settings = useStore((s) => s.settings)
  const media = useStore((s) => s.media)
  const { updateOutputSettings, updateSettings } = useStore.getState()

  return (
    <div className="grid max-w-3xl grid-cols-2 gap-5">
      <Field label={t('Màu nền khi trống')}>
        {(id) => <ColorInput id={id} value={output.backgroundColor} onChange={(backgroundColor) => updateOutputSettings({ backgroundColor })} />}
      </Field>
      <Field label={t('Đồng hồ trên màn hình khán phòng')}>
        {(id) => (
          <select
            id={id}
            value={output.showClock ? output.clockPosition : 'off'}
            onChange={(e) =>
              e.target.value === 'off'
                ? updateOutputSettings({ showClock: false })
                : updateOutputSettings({ showClock: true, clockPosition: e.target.value as OutputSettings['clockPosition'] })
            }
            className="input"
          >
            <option value="off">{t('Tắt')}</option>
            <option value="top-left">{t('Trên trái')}</option>
            <option value="top-right">{t('Trên phải')}</option>
            <option value="bottom-left">{t('Dưới trái')}</option>
            <option value="bottom-right">{t('Dưới phải')}</option>
          </select>
        )}
      </Field>
      <Field label={t('Logo (F6)')} hint={t('Ảnh trong thư viện Media, hiện toàn màn hình khi bấm F6 hoặc nút Logo.')}>
        {(id) => (
          <select id={id} value={settings.logoMediaId} onChange={(e) => updateSettings({ logoMediaId: e.target.value })} className="input">
            <option value="">{t('— Chưa chọn —')}</option>
            {media
              .filter((m) => m.type === 'image')
              .map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
          </select>
        )}
      </Field>
      <p className="col-span-2 text-xs text-muted">
        {t('Màn hình khán phòng mở trên màn hình phụ thứ nhất, màn hình sân khấu trên màn hình phụ thứ hai (nếu có).')}
      </p>
    </div>
  )
}

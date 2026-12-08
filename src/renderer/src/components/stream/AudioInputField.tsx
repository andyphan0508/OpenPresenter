import { useAudioInputs, useAudioLevel, type AudioInput } from '../../hooks/useAudioInputs'
import { Field } from '../ui/Field'
import { t } from '../../i18n'

interface Props {
  value: AudioInput | null
  onChange: (d: AudioInput | null) => void
  locked: boolean
  active: boolean // dialog open → inputs are listed and metered
}

// Mixer / interface feed that is sent with the picture. "Không có" = silent audio, so the stream stays valid.
export function AudioInputField({ value, onChange, locked, active }: Props) {
  const { inputs, denied } = useAudioInputs(active)
  const level = useAudioLevel(value?.deviceId ?? null, active)
  // The saved device may have a different id in this origin; match by label.
  const current = inputs.find((d) => d.deviceId === value?.deviceId) ?? inputs.find((d) => value && d.label === value.label)

  return (
    <Field label={t('Ngõ vào âm thanh')} hint={t('Chọn dây ra của bàn mixer. Âm thanh được lấy nguyên bản, không lọc tiếng ồn hay tự chỉnh âm lượng.')}>
      {(id) => (
        <div className="space-y-2">
          <select
            id={id}
            className="input"
            value={current?.deviceId ?? ''}
            disabled={locked}
            onChange={(e) => onChange(inputs.find((d) => d.deviceId === e.target.value) ?? null)}
          >
            <option value="">{t('Không có (phát không tiếng)')}</option>
            {inputs.map((d) => (
              <option key={d.deviceId} value={d.deviceId}>
                {d.label}
              </option>
            ))}
          </select>
          <div
            role="meter"
            aria-label={t('Mức âm thanh')}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(level * 100)}
            className="h-2 overflow-hidden rounded-full bg-app"
          >
            <div
              className={`h-full rounded-full transition-[width] duration-75 ${level > 0.9 ? 'bg-danger' : level > 0.7 ? 'bg-live' : 'bg-ok'}`}
              style={{ width: `${level * 100}%` }}
            />
          </div>
          {denied && <p className="text-2xs text-danger">{t('Chưa được phép dùng micro. Mở Cài đặt hệ thống → Quyền riêng tư → Micro và bật OpenPresenter.')}</p>}
        </div>
      )}
    </Field>
  )
}

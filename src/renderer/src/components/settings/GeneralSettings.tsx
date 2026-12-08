import { Moon, Sun } from '@phosphor-icons/react'
import { setSimpleMode } from '../../helpers/simpleMode'
import { t, type Language } from '../../i18n'
import { useStore } from '../../store'
import { Field } from '../ui/Field'
import { Tabs } from '../ui/Tabs'
import { ToggleRow } from './ToggleRow'

export function GeneralSettings() {
  const settings = useStore((s) => s.settings)
  const scheme = useStore((s) => s.colorScheme)
  const updateSettings = useStore((s) => s.updateSettings)
  const toggleColorScheme = useStore((s) => s.toggleColorScheme)

  return (
    <div className="max-w-xl space-y-6">
      <Field label={t('Ngôn ngữ')} hint={t('Áp dụng cho menu và giao diện điều khiển. Nội dung slide không bị dịch.')}>
        {() => (
          <Tabs<Language>
            variant="segmented"
            value={settings.language ?? 'vi'}
            onChange={(language) => updateSettings({ language })}
            tabs={[
              { id: 'vi', label: t('Tiếng Việt') },
              { id: 'en', label: 'English' }
            ]}
          />
        )}
      </Field>
      <Field label={t('Giao diện')}>
        {() => (
          <Tabs
            variant="segmented"
            value={scheme}
            onChange={(s) => s !== scheme && toggleColorScheme()}
            tabs={[
              { id: 'dark', label: t('Tối'), icon: <Moon size={14} /> },
              { id: 'light', label: t('Sáng'), icon: <Sun size={14} /> }
            ]}
          />
        )}
      </Field>
      <div className="space-y-2">
        <ToggleRow
          checked={settings.simpleMode}
          onChange={setSimpleMode}
          title={t('Chế độ đơn giản')}
          hint={t('Dành cho một người vận hành: ẩn Reflow, Thêm, Kinh Thánh/Themes/OCR, Hẹn giờ và Props; ô slide lớn hơn.')}
        />
        <ToggleRow
          checked={settings.uiMotion}
          onChange={(uiMotion) => updateSettings({ uiMotion })}
          title={t('Hiệu ứng giao diện')}
          hint={t('Tắt trên máy yếu: bỏ hiệu ứng nảy, làm mờ nền, chuyển động của giao diện điều khiển (không ảnh hưởng màn hình chiếu).')}
        />
        <ToggleRow
          checked={settings.autoHotKeys}
          onChange={(autoHotKeys) => updateSettings({ autoHotKeys })}
          title={t('Tự gán phím tắt theo nhãn khi thêm bài vào buổi nhóm')}
          hint={t('ĐK → C, Cầu nối → B, Kết → E, Intro → I, Tag → T. Câu (verse) không gán — dùng → hoặc gõ số + Enter.')}
        />
      </div>
    </div>
  )
}

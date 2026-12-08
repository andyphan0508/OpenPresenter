import { t } from '../../i18n'
import { useStore } from '../../store'
import { ThemeBin } from '../themes/ThemeBin'
import { ThemeSelect } from '../themes/ThemeSelect'
import { Field } from '../ui/Field'

// Defaults on top, the full theme manager (folders, tiles, editor) below.
export function ThemesSettings() {
  const settings = useStore((s) => s.settings)
  const updateSettings = useStore((s) => s.updateSettings)
  return (
    <div className="flex h-full flex-col">
      <div className="grid grid-cols-2 gap-5 border-b border-line px-6 py-4">
        <Field label={t('Theme mặc định cho bài hát')}>
          {(id) => <ThemeSelect id={id} value={settings.songThemeId} onChange={(songThemeId) => updateSettings({ songThemeId })} />}
        </Field>
        <Field label={t('Theme mặc định cho Kinh Thánh')}>
          {(id) => <ThemeSelect id={id} value={settings.bibleThemeId} onChange={(bibleThemeId) => updateSettings({ bibleThemeId })} />}
        </Field>
      </div>
      <div className="min-h-0 flex-1">
        <ThemeBin />
      </div>
    </div>
  )
}

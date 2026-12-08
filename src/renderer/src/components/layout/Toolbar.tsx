import { BookOpenText, GearSix, ImageSquare, MagnifyingGlass, MonitorPlay, PencilSimple, TextAlignLeft } from '@phosphor-icons/react'
import { useState } from 'react'
import { focusSongSearch } from '../../helpers/newItems'
import { useCurrentItem } from '../../hooks/useCurrentItem'
import { useUiFeatures } from '../../hooks/useUiFeatures'
import { t } from '../../i18n'
import { useStore } from '../../store'
import { ReflowDialog } from '../show/ReflowDialog'
import { ThemeEditorDialog } from '../themes/ThemeEditorDialog'
import { LiveButton } from '../stream/LiveButton'
import { NotificationsButton } from '../updates/NotificationsButton'
import { AddMenu } from './AddMenu'
import { ScreenToggles, type ScreenProps } from './ScreenToggles'
import { ThemeButton } from './ThemeButton'
import { ToolButton, ToolDivider } from './ToolButton'

// One row, draggable (traffic lights live in the left padding). Groups: search/theme · mode · media · screens · settings.
export function Toolbar(props: ScreenProps) {
  const mode = useStore((s) => s.mode)
  const setMode = useStore((s) => s.setMode)
  const bin = useStore((s) => s.bottomBin)
  const toggleBin = useStore((s) => s.toggleBottomBin)
  const openSettings = useStore((s) => s.openSettings)
  const songThemeId = useStore((s) => s.settings.songThemeId)
  const library = useStore((s) => s.leftTab === 'library')
  const { pres, item } = useCurrentItem()
  const features = useUiFeatures()
  const [reflow, setReflow] = useState(false)
  const [themeEditor, setThemeEditor] = useState(false)

  return (
    <header className="app-drag flex h-14 flex-shrink-0 items-center gap-1 border-b border-line-strong bg-chrome pl-20 pr-3">
      <ToolButton label={t('Tìm')} icon={<MagnifyingGlass size={20} />} title={t('Tìm bài hát trong thư viện')} onClick={focusSongSearch} />
      <ThemeButton />
      <ToolDivider />

      <div role="group" aria-label={t('Chế độ')} className="flex items-center gap-0.5 rounded-lg bg-app p-0.5">
        <ToolButton label={t('Trình chiếu')} icon={<MonitorPlay size={20} />} active={mode === 'show'} onClick={() => setMode('show')} />
        <ToolButton label={t('Soạn thảo')} icon={<PencilSimple size={20} />} active={mode === 'edit'} onClick={() => setMode('edit')} />
        {features.reflow && (
          <ToolButton
            label="Reflow"
            icon={<TextAlignLeft size={20} />}
            disabled={!item || library}
            title={item && !library ? t('Sửa cả mục dưới dạng văn bản') : t('Chọn một slide trong chương trình trước')}
            onClick={() => setReflow(true)}
          />
        )}
        {features.hasBin('bible') && <ToolButton label={t('Kinh Thánh')} icon={<BookOpenText size={20} />} active={bin === 'bible'} onClick={() => toggleBin('bible')} />}
        {features.addMenu && <AddMenu onThemeEditor={() => setThemeEditor(true)} />}
      </div>
      <ToolDivider />

      <ToolButton label="Media" icon={<ImageSquare size={20} />} active={bin === 'media'} onClick={() => toggleBin('media')} />
      <LiveButton />
      <ToolDivider />

      <ScreenToggles {...props} />

      <div className="flex-1" />
      <NotificationsButton />
      <ToolButton label={t('Cài đặt')} icon={<GearSix size={20} />} onClick={() => openSettings()} />

      {reflow && pres && item && <ReflowDialog presId={pres.id} item={item} onClose={() => setReflow(false)} />}
      {themeEditor && <ThemeEditorDialog themeId={item?.slides[0]?.themeId || songThemeId} onClose={() => setThemeEditor(false)} />}
    </header>
  )
}

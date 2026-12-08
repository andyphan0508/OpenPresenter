import { Palette } from '@phosphor-icons/react'
import { useCurrentItem } from '../../hooks/useCurrentItem'
import { useStore } from '../../store'
import { commitStep } from '../../store/history'
import { ThemeSelect } from '../themes/ThemeSelect'
import { Popover } from '../ui/Popover'
import { ToolButton } from './ToolButton'

// Pick the theme of the service item that holds the current slide.
export function ThemeButton() {
  const { pres, item } = useCurrentItem()
  const group = item?.group
  return (
    <Popover
      trigger={(toggle, open) => (
        <ToolButton label="Theme" icon={<Palette size={20} />} onClick={toggle} disabled={!group} active={open} aria-haspopup="dialog" aria-expanded={open}
          title={group ? `Đổi theme của “${group.title}”` : 'Chọn một slide của bài/mục trước'} />
      )}
    >
      {pres && group && (
        <label className="block">
          <span className="label">Theme · {group.title}</span>
          <ThemeSelect
            aria-label="Theme của mục đang chọn"
            value={item.slides[0]?.themeId ?? ''}
            placeholder="Không theme"
            onChange={(id) => {
              commitStep()
              useStore.getState().setGroupTheme(pres.id, group.id, id)
            }}
          />
        </label>
      )}
    </Popover>
  )
}

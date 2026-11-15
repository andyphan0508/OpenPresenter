import { Broadcast, DeviceMobile, GearSix, Layout, MagnifyingGlass, Monitor, MonitorPlay, Moon, Sun } from '@phosphor-icons/react'
import type { ReactNode } from 'react'
import type { DisplayKind } from '../../api/display'
import type { DecklinkControl } from '../../hooks/useDecklink'
import { useStore } from '../../store'
import { IconButton } from '../ui/IconButton'

export interface ToolbarProps {
  displays: Record<DisplayKind, boolean>
  remoteRunning: boolean
  onToggleDisplay: (kind: DisplayKind) => void
  decklink: DecklinkControl
}

function ScreenToggle({ on, label, icon, onClick, compact }: { on: boolean; label: string; icon: ReactNode; onClick: () => void; compact?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      title={on ? `Tắt màn hình ${label}` : `Bật màn hình ${label}`}
      aria-label={label}
      className={`no-drag flex h-8 flex-shrink-0 items-center gap-2 rounded-md border ${compact ? 'px-2' : 'px-3'} text-xs font-semibold cursor-pointer transition-colors duration-150 ${
        on ? 'border-live bg-live text-white' : 'border-line-strong bg-surface text-fg-2 hover:text-fg'
      }`}
    >
      {icon}
      {!compact && label}
      <span className={`h-1.5 w-1.5 rounded-full ${on ? 'bg-white' : 'bg-faint'}`} />
    </button>
  )
}

// Right end of both toolbars (Pro7 and Pro6 layouts): screens, find, remote, settings, theme, layout switch.
// compact (Pro6 bar, which also holds the clear buttons): screen toggles show icon + status dot only.
export function ToolbarControls({ displays, remoteRunning, onToggleDisplay, decklink, compact }: ToolbarProps & { compact?: boolean }) {
  const colorScheme = useStore((s) => s.colorScheme)
  const toggleColorScheme = useStore((s) => s.toggleColorScheme)
  const openDialog = useStore((s) => s.openDialog)
  const layout = useStore((s) => s.settings.uiLayout)
  const updateSettings = useStore((s) => s.updateSettings)
  // Switching remounts the preview, whose video drives the audio and the output clock — not while one plays.
  const videoOn = useStore((s) => !!s.mediaClock)

  // Blackmagic toggle only once the driver is installed; a failed start opens its settings to show why.
  const toggleDecklink = async () => {
    if (decklink.status.running) return decklink.stop()
    if ((await decklink.start()).error) openDialog('blackmagic')
  }
  const other = layout === 'pro6' ? 'ProPresenter 7' : 'ProPresenter 6'

  return (
    <div className="no-drag flex flex-shrink-0 items-center gap-2">
      <ScreenToggle on={displays.output} label="Khán phòng" icon={<Monitor size={14} />} onClick={() => onToggleDisplay('output')} compact={compact} />
      <ScreenToggle on={displays.stage} label="Sân khấu" icon={<MonitorPlay size={14} />} onClick={() => onToggleDisplay('stage')} compact={compact} />
      {decklink.info?.available && (
        <ScreenToggle on={decklink.status.running} label="Blackmagic" icon={<Broadcast size={14} />} onClick={toggleDecklink} compact={compact} />
      )}
      <div className="mx-1 h-6 w-px bg-line" />
      <IconButton label="Tìm & thay thế (⌘F)" icon={<MagnifyingGlass size={18} />} onClick={() => openDialog('findReplace')} />
      <div className="relative">
        <IconButton label="Điều khiển từ điện thoại" icon={<DeviceMobile size={18} />} onClick={() => openDialog('remote')} />
        {remoteRunning && <span className="pointer-events-none absolute right-1 top-1 h-2 w-2 rounded-full bg-green-500" />}
      </div>
      <IconButton label="Cài đặt" icon={<GearSix size={18} />} onClick={() => openDialog('settings')} />
      <IconButton
        label={colorScheme === 'dark' ? 'Giao diện sáng' : 'Giao diện tối'}
        icon={colorScheme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        onClick={toggleColorScheme}
      />
      <IconButton
        label={videoOn ? 'Dừng video đang chiếu trước khi đổi bố cục' : `Đổi sang bố cục kiểu ${other}`}
        icon={<Layout size={18} />}
        active={layout === 'pro6'}
        disabled={videoOn}
        onClick={() => updateSettings({ uiLayout: layout === 'pro6' ? 'pro7' : 'pro6' })}
      />
    </div>
  )
}

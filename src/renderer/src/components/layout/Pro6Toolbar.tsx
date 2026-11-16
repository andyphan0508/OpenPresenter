import { BookOpenText, ChatText, Clock, ImageSquare, Palette, PencilSimple, Scan, Stack, Television } from '@phosphor-icons/react'
import type { ReactNode } from 'react'
import { useStore } from '../../store'
import type { BottomBin, RightTab } from '../../store/slices/uiSlice'
import { ClearBar } from '../live/ClearBar'
import { ToolbarControls, type ToolbarProps } from './ToolbarControls'

function ToolButton({ label, icon, active, onClick, hint }: { label: string; icon: ReactNode; active: boolean; onClick: () => void; hint?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      title={hint ? `${label} (${hint})` : label}
      className={`no-drag flex h-10 min-w-[44px] flex-shrink-0 flex-col items-center justify-center gap-0.5 whitespace-nowrap rounded-md px-1 text-[10px] font-medium cursor-pointer transition-colors duration-150 ${
        active ? 'bg-select/15 text-select' : 'text-fg-2 hover:bg-raised hover:text-fg'
      }`}
    >
      {icon}
      <span className="leading-none">{label}</span>
    </button>
  )
}

const Divider = () => <div className="mx-1 h-8 w-px flex-shrink-0 bg-line" />

const BINS: { id: BottomBin; label: string; icon: ReactNode }[] = [
  { id: 'media', label: 'Media', icon: <ImageSquare size={18} /> },
  { id: 'bible', label: 'Kinh Thánh', icon: <BookOpenText size={18} /> },
  { id: 'themes', label: 'Themes', icon: <Palette size={18} /> },
  { id: 'ocr', label: 'OCR', icon: <Scan size={18} /> }
]
const DOCKS: { id: RightTab; label: string; icon: ReactNode }[] = [
  { id: 'messages', label: 'Tin nhắn', icon: <ChatText size={18} /> },
  { id: 'props', label: 'Props', icon: <Stack size={18} /> },
  { id: 'timers', label: 'Đồng hồ', icon: <Clock size={18} /> },
  { id: 'stage', label: 'Sân khấu', icon: <Television size={18} /> }
]

// ProPresenter 6 top bar: clear buttons first, then Editor, the media/Bible bins and the docked panels,
// then the same screen/remote/settings controls as the Pro7 bar.
export function Pro6Toolbar(props: ToolbarProps) {
  const mode = useStore((s) => s.mode)
  const setMode = useStore((s) => s.setMode)
  const bin = useStore((s) => s.bottomBin)
  const toggleBin = useStore((s) => s.toggleBottomBin)
  const dockOpen = useStore((s) => s.dockOpen)
  const rightTab = useStore((s) => s.rightTab)
  const toggleDock = useStore((s) => s.toggleDock)

  return (
    <header className="app-drag flex h-12 flex-shrink-0 items-center gap-0.5 overflow-hidden border-b border-line-strong bg-chrome pl-20 pr-3">
      <ClearBar variant="toolbar" />
      <Divider />
      <ToolButton label="Soạn thảo" icon={<PencilSimple size={18} />} active={mode === 'edit'} onClick={() => setMode(mode === 'edit' ? 'show' : 'edit')} />
      <Divider />
      {BINS.map((b) => (
        <ToolButton key={b.id} label={b.label} icon={b.icon} active={bin === b.id} onClick={() => toggleBin(b.id)} />
      ))}
      <Divider />
      {DOCKS.map((d) => (
        <ToolButton key={d.id} label={d.label} icon={d.icon} active={dockOpen && rightTab === d.id} onClick={() => toggleDock(d.id)} />
      ))}
      <div className="min-w-2 flex-1" />
      <ToolbarControls {...props} compact />
    </header>
  )
}

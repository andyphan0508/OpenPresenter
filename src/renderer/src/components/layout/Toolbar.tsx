import { MonitorPlay, PencilSimple, Presentation } from '@phosphor-icons/react'
import { useCurrentPresentation } from '../../hooks/useSelectors'
import { useStore } from '../../store'
import { Tabs } from '../ui/Tabs'
import { ToolbarControls, type ToolbarProps } from './ToolbarControls'

// ProPresenter 7 top bar: mode switch (Show / Edit), current service, then the shared controls.
export function Toolbar(props: ToolbarProps) {
  const mode = useStore((s) => s.mode)
  const setMode = useStore((s) => s.setMode)
  const pres = useCurrentPresentation()

  return (
    <header className="app-drag flex h-11 flex-shrink-0 items-center gap-3 border-b border-line-strong bg-chrome pl-20 pr-3">
      <div className="flex items-center gap-2">
        <span className="flex h-6 w-6 items-center justify-center rounded-md bg-live text-white">
          <Presentation size={15} weight="bold" />
        </span>
        <span className="text-sm font-semibold text-fg">OpenPresenter</span>
      </div>

      <div className="no-drag w-56">
        <Tabs
          variant="segmented"
          value={mode}
          onChange={setMode}
          tabs={[
            { id: 'show', label: 'Trình chiếu', icon: <MonitorPlay size={14} /> },
            { id: 'edit', label: 'Soạn thảo', icon: <PencilSimple size={14} /> }
          ]}
        />
      </div>

      <div className="min-w-0 flex-1 truncate text-center text-xs text-muted">
        {pres ? <span className="font-medium text-fg-2">{pres.name}</span> : 'Chưa mở chương trình'}
      </div>

      <ToolbarControls {...props} />
    </header>
  )
}

import { GridFour, Plus } from '@phosphor-icons/react'
import { useCurrentPresentation } from '../../hooks/useSelectors'
import { useStore } from '../../store'
import { IconButton } from '../ui/IconButton'
import { addStack } from './stackActions'
import { t } from '../../i18n'

// Bottom bar of the slide grid: add a stack (left), tile size (right).
export function GridBar() {
  const pres = useCurrentPresentation()
  const gridSize = useStore((s) => s.settings.gridSize)
  const updateSettings = useStore((s) => s.updateSettings)
  return (
    <footer className="flex h-9 flex-shrink-0 items-center justify-between border-t border-line bg-chrome px-2">
      <IconButton label={t('Thêm stack mới')} icon={<Plus size={16} weight="bold" />} disabled={!pres} onClick={() => pres && addStack(pres.id, null)} />
      <label className="flex items-center gap-2 text-muted">
        <GridFour size={14} aria-hidden />
        <input
          type="range"
          min={140}
          max={360}
          step={10}
          value={gridSize}
          onChange={(e) => updateSettings({ gridSize: +e.target.value })}
          className="w-28 accent-select"
          aria-label={t('Cỡ ô slide')}
        />
      </label>
    </footer>
  )
}

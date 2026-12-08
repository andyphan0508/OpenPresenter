import { Broadcast, Monitor, MonitorPlay } from '@phosphor-icons/react'
import { t } from '../../i18n'
import type { DisplayKind } from '../../api/display'
import type { DecklinkControl } from '../../hooks/useDecklink'
import { useStore } from '../../store'
import { ToolButton } from './ToolButton'

export interface ScreenProps {
  displays: Record<DisplayKind, boolean>
  onToggleDisplay: (kind: DisplayKind) => void
  decklink: DecklinkControl
}

// Audience / stage / Blackmagic outputs with a status dot (Blackmagic only once the driver is there).
export function ScreenToggles({ displays, onToggleDisplay, decklink }: ScreenProps) {
  const openSettings = useStore((s) => s.openSettings)
  // A failed start opens its settings to show why.
  const toggleDecklink = async () => {
    if (decklink.status.running) return decklink.stop()
    if ((await decklink.start()).error) openSettings('blackmagic')
  }
  const tip = (on: boolean, name: string) => on ? t('Tắt màn hình {name}', { name }) : t('Bật màn hình {name}', { name })
  return (
    <>
      <ToolButton label={t('Khán phòng')} icon={<Monitor size={20} />} hasDot on={displays.output} active={displays.output} title={tip(displays.output, t('khán phòng'))} onClick={() => onToggleDisplay('output')} />
      <ToolButton label={t('Sân khấu')} icon={<MonitorPlay size={20} />} hasDot on={displays.stage} active={displays.stage} title={tip(displays.stage, t('sân khấu'))} onClick={() => onToggleDisplay('stage')} />
      {decklink.info?.available && (
        <ToolButton label="Blackmagic" icon={<Broadcast size={20} />} hasDot on={decklink.status.running} active={decklink.status.running} title={tip(decklink.status.running, 'Blackmagic')} onClick={toggleDecklink} />
      )}
    </>
  )
}

import { ChatText, MonitorPlay, MusicNotes, Stack, Timer } from '@phosphor-icons/react'
import type { ReactNode } from 'react'
import { useUiFeatures } from '../../hooks/useUiFeatures'
import { useStore } from '../../store'
import type { RightTab } from '../../store/slices/uiSlice'
import type { StagePayload } from '../../types'
import { AudioPanel } from './AudioPanel'
import { MessagesTab } from './MessagesTab'
import { PropsTab } from './PropsTab'
import { StageTab } from './StageTab'
import { TimersTab } from './TimersTab'
import { t, tk } from '../../i18n'

const TABS: { id: RightTab; label: string; icon: ReactNode }[] = [
  { id: 'audio', label: tk('Âm thanh'), icon: <MusicNotes size={18} /> },
  { id: 'stage', label: tk('Sân khấu'), icon: <MonitorPlay size={18} /> },
  { id: 'messages', label: tk('Tin nhắn'), icon: <ChatText size={18} /> },
  { id: 'timers', label: tk('Hẹn giờ'), icon: <Timer size={18} /> },
  { id: 'props', label: 'Props', icon: <Stack size={18} /> }
]

// Icon tab strip (audio / stage / messages / timers / props) and the body of the selected tab.
export function ShowControls({ stage, stageOpen }: { stage: StagePayload; stageOpen: boolean }) {
  const stored = useStore((s) => s.rightTab)
  const setTab = useStore((s) => s.setRightTab)
  const { hasTab } = useUiFeatures()
  const tab = hasTab(stored) ? stored : 'audio'
  return (
    <>
      <div role="tablist" aria-label={t('Điều khiển trình chiếu')} className="flex border-y border-line bg-head px-1">
        {TABS.filter((tb) => hasTab(tb.id)).map((tb) => {
          const active = tb.id === tab
          return (
            <button
              key={tb.id}
              type="button"
              role="tab"
              aria-selected={active}
              aria-label={t(tb.label)}
              title={t(tb.label)}
              onClick={() => setTab(tb.id)}
              className={`flex h-9 flex-1 items-center justify-center border-b-2 cursor-pointer transition-colors duration-150 ${
                active ? 'border-select text-fg' : 'border-transparent text-muted hover:text-fg'
              }`}
            >
              {tb.icon}
            </button>
          )
        })}
      </div>
      <div role="tabpanel" className="min-h-0 flex-1 overflow-y-auto">
        {tab === 'audio' && <AudioPanel />}
        {tab === 'stage' && <StageTab stage={stage} stageOpen={stageOpen} />}
        {tab === 'messages' && <MessagesTab />}
        {tab === 'timers' && <TimersTab />}
        {tab === 'props' && <PropsTab />}
      </div>
    </>
  )
}

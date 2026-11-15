import { useStore } from '../../store'
import type { StagePayload } from '../../types'
import { Tabs } from '../ui/Tabs'
import { MessagesTab } from './MessagesTab'
import { PropsTab } from './PropsTab'
import { StageTab } from './StageTab'
import { TimersTab } from './TimersTab'

// Stage / messages / timers / props. Right column under the preview (Pro7), or a docked panel (Pro6).
export function ShowControls({ stage, stageOpen }: { stage: StagePayload; stageOpen: boolean }) {
  const tab = useStore((s) => s.rightTab)
  const setTab = useStore((s) => s.setRightTab)
  return (
    <>
      <Tabs
        value={tab}
        onChange={setTab}
        className="border-t border-line"
        tabs={[
          { id: 'stage', label: 'Sân khấu' },
          { id: 'messages', label: 'Tin nhắn' },
          { id: 'timers', label: 'Hẹn giờ' },
          { id: 'props', label: 'Props' }
        ]}
      />
      <div className="min-h-0 flex-1 overflow-y-auto">
        {tab === 'stage' && <StageTab stage={stage} stageOpen={stageOpen} />}
        {tab === 'messages' && <MessagesTab />}
        {tab === 'timers' && <TimersTab />}
        {tab === 'props' && <PropsTab />}
      </div>
    </>
  )
}

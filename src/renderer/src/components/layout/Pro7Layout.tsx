import { Panel, PanelGroup } from 'react-resizable-panels'
import { useStore } from '../../store'
import type { OutputPayload, StagePayload } from '../../types'
import { LivePanel } from '../live/LivePanel'
import { CenterArea } from '../show/CenterArea'
import { BottomBin } from './BottomBin'
import { LeftSidebar } from './LeftSidebar'
import { PanelHandle } from './PanelHandle'

export interface LayoutProps {
  output: OutputPayload
  stage: StagePayload
  outputOpen: boolean
  stageOpen: boolean
}

// ProPresenter 7: service/library tabs left, slides + bins center, preview + clears + show controls right.
export function Pro7Layout({ output, stage, outputOpen, stageOpen }: LayoutProps) {
  const bottomBin = useStore((s) => s.bottomBin)
  return (
    <PanelGroup direction="horizontal" autoSaveId="op-main" className="min-h-0 flex-1">
      <Panel id="left" order={1} defaultSize={19} minSize={14} maxSize={32}>
        <LeftSidebar />
      </Panel>
      <PanelHandle />
      <Panel id="center" order={2} minSize={35}>
        <PanelGroup direction="vertical" autoSaveId="op-center">
          <Panel id="stage-area" order={1} minSize={30}>
            <CenterArea />
          </Panel>
          {bottomBin && (
            <>
              <PanelHandle vertical />
              <Panel id="bin" order={2} defaultSize={38} minSize={20}>
                <BottomBin />
              </Panel>
            </>
          )}
        </PanelGroup>
      </Panel>
      <PanelHandle />
      <Panel id="right" order={3} defaultSize={23} minSize={18} maxSize={36}>
        <LivePanel output={output} stage={stage} outputOpen={outputOpen} stageOpen={stageOpen} />
      </Panel>
    </PanelGroup>
  )
}

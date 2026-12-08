import { Panel, PanelGroup } from 'react-resizable-panels'
import { useStore } from '../../store'
import type { OutputPayload, StagePayload } from '../../types'
import { LivePanel } from '../live/LivePanel'
import { CenterArea } from '../show/CenterArea'
import { BottomBin } from './BottomBin'
import { LeftPanel } from './LeftPanel'
import { PanelHandle } from './PanelHandle'

export interface LayoutProps {
  output: OutputPayload
  stage: StagePayload
  outputOpen: boolean
  stageOpen: boolean
}

// Outline + detail left, slides + bins center, preview + clear rail + show controls right. Mounts the preview once.
export function MainLayout({ output, stage, outputOpen, stageOpen }: LayoutProps) {
  const bottomBin = useStore((s) => s.bottomBin)
  return (
    <PanelGroup direction="horizontal" autoSaveId="op-main-v2" className="min-h-0 flex-1">
      <Panel id="left" order={1} defaultSize={20} minSize={15} maxSize={32}>
        <LeftPanel />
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
      <Panel id="right" order={3} defaultSize={27} minSize={22} maxSize={40}>
        <LivePanel output={output} stage={stage} outputOpen={outputOpen} stageOpen={stageOpen} />
      </Panel>
    </PanelGroup>
  )
}

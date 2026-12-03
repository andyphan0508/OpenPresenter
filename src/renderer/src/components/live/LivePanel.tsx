import type { OutputPayload, StagePayload } from '../../types'
import { AudioPanel } from './AudioPanel'
import { ClearBar } from './ClearBar'
import { PreviewPanel } from './PreviewPanel'
import { ShowControls } from './ShowControls'

interface LivePanelProps {
  output: OutputPayload
  stage: StagePayload
  outputOpen: boolean
  stageOpen: boolean
}

// Right column (ProPresenter 7): preview, clear row, show-control tabs.
export function LivePanel({ output, stage, outputOpen, stageOpen }: LivePanelProps) {
  return (
    <aside className="flex h-full flex-col bg-panel">
      <PreviewPanel payload={output} outputOpen={outputOpen} />
      <ClearBar />
      <AudioPanel />
      <ShowControls stage={stage} stageOpen={stageOpen} />
    </aside>
  )
}

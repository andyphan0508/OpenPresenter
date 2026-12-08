import { useState } from 'react'
import { useMediaClockPublisher } from '../../hooks/useMediaClock'
import type { OutputPayload, StagePayload } from '../../types'
import { ClearBar } from './ClearBar'
import { MediaTransport } from './MediaTransport'
import { PreviewPanel } from './PreviewPanel'
import { ShowControls } from './ShowControls'

interface LivePanelProps {
  output: OutputPayload
  stage: StagePayload
  outputOpen: boolean
  stageOpen: boolean
}

// Right column: preview + clear rail, transport, then the show-control tabs. The preview video lives here,
// so the transport can sit under the preview without mounting the preview twice.
export function LivePanel({ output, stage, outputOpen, stageOpen }: LivePanelProps) {
  const [video, setVideo] = useState<HTMLVideoElement | null>(null)
  useMediaClockPublisher(video)
  return (
    <aside className="flex h-full flex-col bg-panel">
      <div className="flex gap-2 p-3 pb-1">
        <PreviewPanel payload={output} outputOpen={outputOpen} onVideo={setVideo} />
        <ClearBar />
      </div>
      <div className="pb-2">
        <MediaTransport video={video} />
      </div>
      <ShowControls stage={stage} stageOpen={stageOpen} />
    </aside>
  )
}

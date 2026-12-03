import { Panel, PanelGroup } from 'react-resizable-panels'
import { usePro6Focus } from '../../hooks/usePro6Focus'
import { useStore } from '../../store'
import { LibrarySidebar } from '../library/LibrarySidebar'
import { AudioPanel } from '../live/AudioPanel'
import { PreviewPanel } from '../live/PreviewPanel'
import { ShowControls } from '../live/ShowControls'
import { ServiceSidebar } from '../service/ServiceSidebar'
import { CenterArea } from '../show/CenterArea'
import { BottomBin } from './BottomBin'
import { PanelHandle } from './PanelHandle'
import type { LayoutProps } from './Pro7Layout'

// ProPresenter 6: left column = output preview / library / playlist stacked; slide viewer + bins center;
// messages / props / clocks / stage open as a panel docked on the right from the toolbar.
export function Pro6Layout({ output, stage, outputOpen, stageOpen }: LayoutProps) {
  usePro6Focus()
  const bottomBin = useStore((s) => s.bottomBin)
  const dockOpen = useStore((s) => s.dockOpen)

  return (
    <PanelGroup direction="horizontal" autoSaveId="op-main-pro6" className="min-h-0 flex-1">
      <Panel id="left" order={1} defaultSize={27} minSize={20} maxSize={40}>
        <PanelGroup direction="vertical" autoSaveId="op-left-pro6">
          <Panel id="preview" order={1} defaultSize={30} minSize={20}>
            <div className="h-full overflow-y-auto bg-panel">
              <PreviewPanel payload={output} outputOpen={outputOpen} />
            </div>
          </Panel>
          <PanelHandle vertical />
          <Panel id="audio" order={2} defaultSize={20} minSize={6}>
            <div className="h-full overflow-y-auto bg-panel">
              <AudioPanel />
            </div>
          </Panel>
          <PanelHandle vertical />
          <Panel id="library" order={3} defaultSize={24} minSize={12}>
            <section aria-label="Thư viện" className="flex h-full flex-col bg-panel">
              <h2 className="panel-head panel-title">Thư viện</h2>
              <div className="min-h-0 flex-1">
                <LibrarySidebar />
              </div>
            </section>
          </Panel>
          <PanelHandle vertical />
          <Panel id="playlist" order={4} defaultSize={26} minSize={14}>
            <div className="h-full bg-panel">
              <ServiceSidebar />
            </div>
          </Panel>
        </PanelGroup>
      </Panel>
      <PanelHandle />
      <Panel id="center" order={2} minSize={35}>
        <PanelGroup direction="vertical" autoSaveId="op-center-pro6">
          <Panel id="slides" order={1} minSize={30}>
            <CenterArea />
          </Panel>
          {bottomBin && (
            <>
              <PanelHandle vertical />
              <Panel id="bin" order={2} defaultSize={36} minSize={20}>
                <BottomBin />
              </Panel>
            </>
          )}
        </PanelGroup>
      </Panel>
      {dockOpen && (
        <>
          <PanelHandle />
          <Panel id="dock" order={3} defaultSize={22} minSize={16} maxSize={34}>
            <aside className="flex h-full flex-col bg-panel">
              <ShowControls stage={stage} stageOpen={stageOpen} />
            </aside>
          </Panel>
        </>
      )}
    </PanelGroup>
  )
}

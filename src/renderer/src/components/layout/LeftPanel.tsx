import { Panel, PanelGroup } from 'react-resizable-panels'
import { t } from '../../i18n'
import { useStore } from '../../store'
import { LibraryOutline } from '../library/LibraryOutline'
import { LibrarySidebar } from '../library/LibrarySidebar'
import { PresentationList } from '../service/PresentationList'
import { ServiceSidebar } from '../service/ServiceSidebar'
import { PanelHandle } from './PanelHandle'

// Left column: outline (library + services) on top, detail of the selected entry below.
export function LeftPanel() {
  const library = useStore((s) => s.leftTab === 'library')
  return (
    <aside className="h-full bg-panel">
      <PanelGroup direction="vertical" autoSaveId="op-left">
        <Panel id="outline" order={1} defaultSize={36} minSize={15}>
          <nav aria-label={t('Thư viện và chương trình')} className="h-full overflow-y-auto pb-2 pt-1">
            <LibraryOutline />
            <PresentationList />
          </nav>
        </Panel>
        <PanelHandle vertical />
        <Panel id="detail" order={2} minSize={25}>
          {library ? <LibrarySidebar /> : <ServiceSidebar />}
        </Panel>
      </PanelGroup>
    </aside>
  )
}

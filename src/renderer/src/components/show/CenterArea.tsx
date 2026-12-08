import { useCurrentPresentation, useSelectedSong } from '../../hooks/useSelectors'
import { useStore } from '../../store'
import { SlideEditor } from '../editor/SlideEditor'
import { SongEditor } from '../library/SongEditor'
import { SongView } from '../library/SongView'
import { GridBar } from './GridBar'
import { SlideGrid } from './SlideGrid'
import { t } from '../../i18n'

// Center pane: what it shows depends on the mode (Show/Edit) and whether the library is the selected entry.
// A thin header names what is open; the grid has a bottom bar (add stack, tile size).
export function CenterArea() {
  const mode = useStore((s) => s.mode)
  const library = useStore((s) => s.leftTab === 'library')
  const pres = useCurrentPresentation()
  const song = useSelectedSong()
  const title = library ? (song?.title ?? t('Thư viện bài hát')) : (pres?.name ?? t('Chưa mở chương trình'))

  return (
    <div className="flex h-full flex-col bg-app">
      <header className="flex h-8 flex-shrink-0 items-center border-b border-line bg-head px-3">
        <h2 className="min-w-0 truncate text-[13px] font-semibold text-fg">{title}</h2>
      </header>
      <div className="min-h-0 flex-1">
        {library ? mode === 'edit' ? <SongEditor /> : <SongView /> : mode === 'edit' ? <SlideEditor /> : <SlideGrid />}
      </div>
      {!library && mode === 'show' && <GridBar />}
    </div>
  )
}

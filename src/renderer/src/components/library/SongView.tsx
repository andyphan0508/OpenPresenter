import { Export, MusicNotes, PencilSimple, Play, Plus, Trash } from '@phosphor-icons/react'
import { useMemo } from 'react'
import { FILTERS, saveTextFile } from '../../api/files'
import { songToOpenLyrics } from '../../helpers/openLyrics'
import { LIBRARY_LIVE_ID, songPreviewSlides } from '../../helpers/libraryShow'
import { songRefLabel } from '../../helpers/songSearch'
import { addToService as addWithToast } from '../../hooks/addToService'
import { useSelectedSong } from '../../hooks/useSelectors'
import { t } from '../../i18n'
import { useStore } from '../../store'
import { useContextMenu } from '../ui/ContextMenu'
import { SlideTile } from '../show/SlideTile'
import { Button } from '../ui/Button'
import { EmptyState } from '../ui/EmptyState'
import { IconButton } from '../ui/IconButton'
import { ArrangementBar } from './ArrangementBar'

// A library song opened in the center: preview in sing order, add to service, edit, export.
export function SongView() {
  const song = useSelectedSong()
  const themes = useStore((s) => s.themes)
  const songThemeId = useStore((s) => s.settings.songThemeId)
  const gridSize = useStore((s) => s.settings.gridSize)
  const currentPresentationId = useStore((s) => s.currentPresentationId)
  const autoHotKeys = useStore((s) => s.settings.autoHotKeys)
  const liveSlideId = useStore((s) => s.liveSlideId)
  const livePresentationId = useStore((s) => s.livePresentationId)
  const { updateSong, deleteSong, selectSong, setMode, addSongToService, goLive, goLiveLibrary } = useStore.getState()
  const { openMenu, menuElement } = useContextMenu()

  const previews = useMemo(() => (song ? songPreviewSlides(song, songThemeId, autoHotKeys) : []), [song, songThemeId, autoHotKeys])

  if (!song) {
    return <EmptyState icon={<MusicNotes size={36} />} title={t('Chọn một bài hát')} hint={t('Tìm theo tên, lời hoặc số bài ở cột bên trái.')} />
  }

  const addToService = (live: boolean) => {
    const first = addWithToast(song.title, (id) => addSongToService(id, song))
    if (live && first) goLive(first)
  }

  const exportOpenLyrics = () => saveTextFile(`${song.title}.xml`, songToOpenLyrics(song), FILTERS.openLyrics)

  const ref = songRefLabel(song)

  return (
    <div className="flex h-full flex-col bg-app">
      <header className="flex items-center justify-between gap-4 border-b border-line bg-panel px-4 py-3">
        <div className="min-w-0">
          <h1 className="truncate text-lg font-semibold text-fg">{song.title}</h1>
          <p className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-muted">
            {ref && <span className="font-mono text-fg-2">{ref}</span>}
            {song.author && <span>{song.author}</span>}
            {song.key && <span>{t('Giọng {key}', { key: song.key })}</span>}
            <span>{t('{n} đoạn', { n: song.slides.length })}</span>
            {song.copyright && <span>© {song.copyright}</span>}
          </p>
        </div>
        <div className="flex flex-shrink-0 items-center gap-1.5">
          <IconButton label={t('Xuất OpenLyrics (.xml)')} icon={<Export size={17} />} onClick={exportOpenLyrics} />
          <IconButton
            tone="danger"
            label={t('Xóa bài hát')}
            icon={<Trash size={17} />}
            onClick={() => {
              if (confirm(t('Xóa "{title}" khỏi thư viện?', { title: song.title }))) {
                deleteSong(song.id)
                selectSong(null)
              }
            }}
          />
          <Button icon={<PencilSimple size={15} />} onClick={() => setMode('edit')}>
            {t('Soạn lời')}
          </Button>
          <Button variant="primary" icon={<Plus size={15} />} disabled={!currentPresentationId} onClick={() => addToService(false)} title={currentPresentationId ? '' : t('Mở một buổi nhóm trước')}>
            {t('Thêm vào chương trình')}
          </Button>
          <Button variant="live" icon={<Play size={15} weight="fill" />} disabled={!currentPresentationId} onClick={() => addToService(true)}>
            {t('Thêm & chiếu')}
          </Button>
        </div>
      </header>

      <ArrangementBar song={song} onChange={(u) => updateSong(song.id, u)} />

      <p className="px-4 pt-2 text-xs text-muted">{t('Bấm slide để chiếu ngay — không cần thêm vào chương trình.')}</p>
      <div
        className="grid flex-1 content-start gap-3 overflow-y-auto p-4"
        style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${gridSize}px, 1fr))` }}
      >
        {previews.map((slide, i) => (
          <div key={slide.id} className="-m-1 p-1" style={{ contentVisibility: 'auto', containIntrinsicHeight: `auto ${Math.round((gridSize * 9) / 16) + 32}px` }}>
          <SlideTile
            slide={slide}
            themes={themes}
            index={i}
            live={slide.id === liveSlideId && livePresentationId === LIBRARY_LIVE_ID}
            onClick={() => goLiveLibrary(song, previews, slide.id)}
            onContextMenu={(e) =>
              openMenu(e, [
                { label: t('Chiếu'), icon: <Play size={15} weight="fill" />, onSelect: () => goLiveLibrary(song, previews, slide.id) },
                { label: t('Thêm bài vào chương trình'), icon: <Plus size={15} />, disabled: !currentPresentationId, onSelect: () => addToService(false) },
                'separator',
                { label: t('Soạn lời'), icon: <PencilSimple size={15} />, onSelect: () => setMode('edit') }
              ])
            }
          />
          </div>
        ))}
      </div>
      {menuElement}
    </div>
  )
}

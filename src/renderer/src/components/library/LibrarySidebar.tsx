import { ClipboardText, CloudArrowDown, FileText, FilePpt, MagnifyingGlass, MusicNotes, Plus, UploadSimple } from '@phosphor-icons/react'
import { useDeferredValue, useMemo, useState } from 'react'
import { sectionColor } from '../../constants/sections'
import { newSong } from '../../helpers/newItems'
import { OTHER_SONGBOOK, SONGBOOKS } from '../../constants/songbooks'
import { t } from '../../i18n'
import { songMatches, songRefLabel } from '../../helpers/songSearch'
import { addToService } from '../../hooks/addToService'
import { useSongImport } from '../../hooks/useSongImport'
import { useStore } from '../../store'
import { setDrag } from '../../helpers/dnd'
import { commitStep } from '../../store/history'
import type { Song } from '../../types'
import { Button } from '../ui/Button'
import { useContextMenu } from '../ui/ContextMenu'
import { EmptyState } from '../ui/EmptyState'
import { Menu } from '../ui/Menu'

const MAX_ROWS = 300
const FILTERS = ['all', ...SONGBOOKS.map((b) => b.name), OTHER_SONGBOOK] as const

function inBook(books: string[], filter: string) {
  if (filter === 'all') return true
  if (filter === OTHER_SONGBOOK) return !books.some((b) => SONGBOOKS.some((s) => s.name === b))
  return books.includes(filter)
}

// Song library list: diacritic-insensitive search (title, lyrics, "TC 123"), hymnal filter, imports.
export function LibrarySidebar() {
  const songs = useStore((s) => s.songs)
  const selectedSongId = useStore((s) => s.selectedSongId)
  const { selectSong, setMode, addSongToService, openDialog } = useStore.getState()
  const { openMenu, menuElement } = useContextMenu()
  const { importOpenLyrics, importMarkdown } = useSongImport()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('all')

  const deferredQuery = useDeferredValue(query)

  // Sort once per library change; per-row derived data is precomputed here too.
  const sorted = useMemo(() => {
    const collator = new Intl.Collator('vi')
    return [...songs]
      .sort((a, b) => collator.compare(a.title, b.title))
      .map((song) => ({ song, ref: songRefLabel(song), types: [...new Set(song.slides.map((s) => s.sectionType))] }))
  }, [songs])

  const visible = useMemo(
    () => sorted.filter((r) => inBook(r.song.songbooks.map((b) => b.book), filter) && songMatches(r.song, deferredQuery)),
    [sorted, filter, deferredQuery]
  )
  const shown = visible.length > MAX_ROWS ? visible.slice(0, MAX_ROWS) : visible

  const songMenu = (song: Song) => [
    { label: t('Thêm vào buổi nhóm'), onSelect: () => addToService(song.title, (id) => addSongToService(id, song)) },
    {
      label: t('Thêm & chiếu'),
      onSelect: () => {
        const first = addToService(song.title, (id) => addSongToService(id, song))
        if (first) useStore.getState().goLive(first)
      }
    },
    { label: t('Sửa bài'), onSelect: () => (selectSong(song.id), setMode('edit')) },
    {
      label: t('Nhân bản bài'),
      onSelect: () => {
        const { id: _id, createdAt: _c, updatedAt: _u, ...fields } = song
        commitStep()
        const s = useStore.getState()
        s.updateSong(s.addSong(fields), { title: t('{title} (bản sao)', { title: song.title }) })
        s.showToast(t('Đã nhân bản “{title}”', { title: song.title }), true)
      }
    },
    'separator' as const,
    {
      label: t('Xóa bài'),
      danger: true,
      onSelect: () => {
        commitStep()
        useStore.getState().deleteSong(song.id)
        useStore.getState().showToast(t('Đã xóa bài “{title}”', { title: song.title }), true)
      }
    }
  ]

  return (
    <div className="flex h-full flex-col">
      <div className="space-y-2 p-2.5">
        <div className="relative">
          <MagnifyingGlass size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('Tên, lời, số bài (TC 123)…')}
            aria-label={t('Tìm bài hát')}
            data-song-search
            className="input pl-8"
          />
        </div>
        <div className="flex flex-wrap gap-1" role="group" aria-label={t('Lọc theo sách')}>
          {FILTERS.map((f) => {
            const label = f === 'all' ? t('Tất cả') : (SONGBOOKS.find((b) => b.name === f)?.short ?? f)
            return (
              <button
                key={f}
                type="button"
                aria-pressed={filter === f}
                onClick={() => setFilter(f)}
                title={f === 'all' ? t('Tất cả bài hát') : f}
                className={`h-6 rounded-full border px-2.5 text-2xs font-medium cursor-pointer transition-colors ${
                  filter === f ? 'border-select bg-select/15 text-select' : 'border-line-strong text-muted hover:text-fg'
                }`}
              >
                {label}
              </button>
            )
          })}
        </div>
        <div className="flex gap-1.5">
          <Button size="sm" variant="primary" icon={<Plus size={14} />} onClick={newSong} className="flex-1">
            {t('Bài mới')}
          </Button>
          <Menu
            align="right"
            trigger={(toggle) => (
              <Button size="sm" icon={<UploadSimple size={14} />} onClick={toggle}>
                {t('Nhập')}
              </Button>
            )}
            items={[
              { label: t('Từ kho bài hát (URL / JSON)…'), icon: <CloudArrowDown size={14} />, onSelect: () => openDialog('songRepo') },
              { label: 'PowerPoint (.pptx)…', icon: <FilePpt size={14} />, onSelect: () => openDialog('pptx') },
              { label: t('Văn bản từ clipboard…'), icon: <ClipboardText size={14} />, onSelect: () => openDialog('clipboard') },
              { label: 'File OpenLyrics (.xml)…', icon: <FileText size={14} />, onSelect: importOpenLyrics },
              { label: 'File Markdown (.md)…', icon: <FileText size={14} />, onSelect: importMarkdown }
            ]}
          />
        </div>
      </div>

      <div className="px-3 pb-1 text-2xs text-muted">
        {shown.length < visible.length ? t('Hiển thị {shown}/{total} — gõ để lọc thêm', { shown: shown.length, total: visible.length }) : t('{n} bài', { n: visible.length })}
      </div>
      <ul className="min-h-0 flex-1 overflow-y-auto px-1.5 pb-2" aria-label={t('Danh sách bài hát')}>
        {visible.length === 0 && (
          <li>
            <EmptyState icon={<MusicNotes size={28} />} title={t('Không tìm thấy bài hát')} hint={t('Thử bỏ dấu hoặc tìm theo số bài, ví dụ “tc 12”.')} />
          </li>
        )}
        {shown.map(({ song, ref, types }) => {
          return (
            <li key={song.id} draggable onDragStart={(e) => setDrag(e, 'song', song.id, 'copy')} onContextMenu={(e) => openMenu(e, songMenu(song))}>
              <button
                type="button"
                onClick={() => selectSong(song.id)}
                onDoubleClick={() => addToService(song.title, (id) => addSongToService(id, song))}
                title={t('Bấm đúp để thêm vào chương trình')}
                className={`w-full rounded-md px-2.5 py-2 text-left cursor-pointer ${
                  song.id === selectedSongId ? 'bg-select/15' : 'hover:bg-raised'
                }`}
              >
                <span className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-[13px] font-medium text-fg">{song.title}</span>
                  {ref && <span className="flex-shrink-0 font-mono text-2xs text-muted">{ref}</span>}
                </span>
                <span className="mt-0.5 flex items-center gap-2">
                  <span className="truncate text-xs text-muted">{song.author || ' '}</span>
                  <span className="ml-auto flex gap-0.5">
                    {types.map((ty) => (
                      <span key={ty} className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: sectionColor(ty) }} />
                    ))}
                  </span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      {menuElement}
    </div>
  )
}

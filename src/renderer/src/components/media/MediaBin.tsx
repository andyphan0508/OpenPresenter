import { ImageSquare, MagnifyingGlass, Plus } from '@phosphor-icons/react'
import { useMemo, useState, type DragEvent } from 'react'
import { pathForFile, pickMediaFiles } from '../../api/media'
import { hasFiles, mediaTypeOf } from '../../helpers/dnd'
import { filterMedia, sortMedia, type MediaFilter, type MediaSort } from '../../helpers/mediaFilter'
import { useStore } from '../../store'
import type { MediaItem } from '../../types'
import { Button } from '../ui/Button'
import { EmptyState } from '../ui/EmptyState'
import { t } from '../../i18n'
import { Menu } from '../ui/Menu'
import { MediaSidebar } from './MediaSidebar'
import { MediaTile } from './MediaTile'

const sorts = (): { id: MediaSort; label: string }[] => [
  { id: 'manual', label: t('Thủ công') },
  { id: 'name', label: t('Tên') },
  { id: 'type', label: t('Loại') }
]

// Media bin (ProPresenter 6 "Video/Image"): category list + thumbnails. Click puts an item on the
// media layer (behind lyrics, F3 clears); Finder files can be dropped in.
export function MediaBin() {
  const media = useStore((s) => s.media)
  const [filter, setFilter] = useState<MediaFilter>({ by: 'all' })
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<MediaSort>('manual')
  const size = useStore((s) => s.settings.mediaTileSize)
  const updateSettings = useStore((s) => s.updateSettings)
  const [dropping, setDropping] = useState(false)

  const shown = useMemo(() => sortMedia(filterMedia(media, filter, query), sort), [media, filter, query, sort])

  // New items inherit the open category so they land where the user is looking.
  const inherit = (): Pick<MediaItem, 'tag' | 'role'> => (filter.by === 'tag' ? { tag: filter.tag } : filter.by === 'role' ? { role: filter.role } : {})
  const add = async () => useStore.getState().addMedia((await pickMediaFiles()).map((m) => ({ ...m, ...inherit() })))

  const onDrop = (e: DragEvent) => {
    setDropping(false)
    if (!hasFiles(e)) return
    e.preventDefault()
    const items: Omit<MediaItem, 'id'>[] = []
    let skipped = 0
    for (const f of [...e.dataTransfer.files]) {
      const path = pathForFile(f)
      const type = path ? mediaTypeOf(path) : null
      if (!type) skipped++
      else items.push({ name: f.name.replace(/\.[^.]+$/, ''), path, type, ...inherit() })
    }
    const s = useStore.getState()
    if (items.length) s.addMedia(items)
    if (items.length || skipped) s.showToast(`${items.length ? t('Đã thêm {n} media', { n: items.length }) : t('Không có file hỗ trợ')}${skipped && items.length ? ` · ${t('bỏ qua {n} file không hỗ trợ', { n: skipped })}` : ''}`)
  }

  return (
    <div
      className={`flex h-full ${dropping ? 'outline outline-2 -outline-offset-2 outline-select bg-select/5' : ''}`}
      onDragOver={(e) => {
        if (!hasFiles(e)) return
        e.preventDefault()
        e.dataTransfer.dropEffect = 'copy'
        setDropping(true)
      }}
      onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setDropping(false)}
      onDrop={onDrop}
    >
      <MediaSidebar media={media} filter={filter} onFilter={setFilter} />
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-2 px-3 py-2">
          <Menu
            trigger={(toggle) => (
              <Button size="sm" onClick={toggle}>
                {t('Sắp xếp')}: {sorts().find((x) => x.id === sort)?.label} ▾
              </Button>
            )}
            items={sorts().map((x) => ({ label: `${sort === x.id ? '✓ ' : '   '}${x.label}`, onSelect: () => setSort(x.id) }))}
          />
          <div className="relative min-w-0 flex-1">
            <MagnifyingGlass size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => e.stopPropagation()} placeholder={t('Tìm media…')} aria-label={t('Tìm media')} className="input h-7 pl-8" />
          </div>
          <span className="text-2xs text-muted">{t('{n} mục', { n: shown.length })}</span>
          <Button size="sm" icon={<Plus size={13} />} onClick={add}>
            {t('Thêm')}
          </Button>
        </div>
        {shown.length === 0 ? (
          <EmptyState
            icon={<ImageSquare size={32} />}
            title={media.length === 0 ? t('Chưa có media') : t('Không có media phù hợp')}
            hint={t('Bấm “Thêm” hoặc kéo ảnh / video từ Finder vào đây.')}
          />
        ) : (
          // Fixed column width = tile side (never stretched) and auto-rows-max so rows keep their height when the bin is short; the list scrolls.
          <ul className="grid min-h-0 flex-1 auto-rows-max content-start justify-start gap-2.5 overflow-y-auto px-3 pb-3" style={{ gridTemplateColumns: `repeat(auto-fill, ${size}px)` }}>
            {shown.map((m) => (
              <MediaTile key={m.id} m={m} />
            ))}
          </ul>
        )}
        <div className="flex items-center justify-between gap-2 border-t border-line px-3 py-1 text-2xs text-muted">
          <span>{t('Bấm để chiếu làm nền phía sau lời · F3 để xóa')}</span>
          <input type="range" min={80} max={280} value={size} onChange={(e) => updateSettings({ mediaTileSize: +e.target.value })} aria-label={t('Cỡ hình thu nhỏ')} className="w-28" />
        </div>
      </div>
    </div>
  )
}

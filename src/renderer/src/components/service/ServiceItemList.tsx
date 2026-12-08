import { ArrowDown, ArrowUp, BookOpenText, MusicNotes, Square, TextT, Trash } from '@phosphor-icons/react'
import { useState, type DragEvent } from 'react'
import { SCRIPTURE_COLOR } from '../../constants/sections'
import { dropSide, hasDrag, readDrag, setDrag } from '../../helpers/dnd'
import { itemOfSlide, serviceItems } from '../../helpers/serviceItems'
import { slideText } from '../../helpers/slideFactory'
import { addToService } from '../../hooks/addToService'
import { useCurrentPresentation } from '../../hooks/useSelectors'
import { useStore } from '../../store'
import { commitStep } from '../../store/history'
import { InlineInput } from '../media/InlineInput'
import { useContextMenu } from '../ui/ContextMenu'
import { EmptyState } from '../ui/EmptyState'
import { IconButton } from '../ui/IconButton'
import { itemMenu } from './itemMenu'
import { t } from '../../i18n'

const KIND = {
  song: { icon: <MusicNotes size={14} />, color: '#ea580c' },
  bible: { icon: <BookOpenText size={14} />, color: SCRIPTURE_COLOR },
  text: { icon: <TextT size={14} />, color: '#0d9488' },
  custom: { icon: <Square size={14} />, color: '#6b7280' }
}

// Order of service for the open presentation: jump to, reorder, remove items.
export function ServiceItemList() {
  const pres = useCurrentPresentation()
  const liveSlideId = useStore((s) => s.liveSlideId)
  const currentSlideId = useStore((s) => s.currentSlideId)
  const { setCurrentSlide, moveGroup, deleteGroup } = useStore.getState()
  const [mark, setMark] = useState<{ key: string; side: 'before' | 'after' } | null>(null)
  const [renamingKey, setRenamingKey] = useState<string | null>(null)
  const { openMenu, menuElement } = useContextMenu()

  if (!pres) return <EmptyState icon={<ListIcon />} title={t('Chọn hoặc tạo một buổi nhóm')} />
  const items = serviceItems(pres.slides)
  if (items.length === 0) {
    return (
      <EmptyState
        icon={<ListIcon />}
        title={t('Chương trình trống')}
        hint={t('Thêm bài hát từ tab Thư viện, hoặc mở ngăn Kinh Thánh ở góc dưới bên trái.')}
      />
    )
  }

  const go = (item: (typeof items)[number]) => {
    setCurrentSlide(item.slides[0].id)
    document.getElementById(`item-${item.key}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const accepts = (e: DragEvent) => hasDrag(e, 'item') || hasDrag(e, 'song') || hasDrag(e, 'media') || hasDrag(e, 'slides')

  // Drops on a row: reorder an item, add a song / media slide there, or move grid slides after it.
  const drop = (e: DragEvent, idx: number) => {
    setMark(null)
    if (!accepts(e)) return
    e.preventDefault()
    const target = items[idx]
    const side = hasDrag(e, 'slides') ? 'after' : dropSide(e, 'y')
    const beforeKey = side === 'before' ? target.key : (items[idx + 1]?.key ?? null)
    const s = useStore.getState()
    const keyOf = (slideId: string) => itemOfSlide(useStore.getState().presentations.find((p) => p.id === pres.id)?.slides ?? [], slideId)?.key
    if (hasDrag(e, 'item')) {
      commitStep()
      s.moveItemTo(pres.id, readDrag(e, 'item'), beforeKey)
    } else if (hasDrag(e, 'song')) {
      const song = s.songs.find((x) => x.id === readDrag(e, 'song'))
      if (song)
        addToService(song.title, (id) => {
          const first = useStore.getState().addSongToService(id, song)
          const key = first && keyOf(first)
          if (key) useStore.getState().moveItemTo(id, key, beforeKey)
          return first
        })
    } else if (hasDrag(e, 'media')) {
      const m = s.media.find((x) => x.id === readDrag(e, 'media'))
      if (m) {
        commitStep()
        const id = s.insertMediaSlide(pres.id, m, null) // standalone item at the end, then moved into place
        useStore.getState().moveItemTo(pres.id, keyOf(id) ?? id, beforeKey)
        s.showToast(t('Đã thêm slide “{name}”', { name: m.name }), true)
      }
    } else {
      const ids = readDrag(e, 'slides')
      if (ids.length) {
        commitStep()
        s.moveSlides(pres.id, ids, target.slides[target.slides.length - 1].id, 'after')
      }
    }
  }

  return (
    <ol className="px-1.5 pb-2">
      {items.map((item, idx) => {
        const ids = item.slides.map((s) => s.id)
        const kind = KIND[item.group?.kind ?? 'custom']
        const isLive = !!liveSlideId && ids.includes(liveSlideId)
        const isCurrent = !!currentSlideId && ids.includes(currentSlideId)
        const title = item.group?.title ?? (slideText(item.slides[0]).split('\n')[0] || 'Slide')
        return (
          <li
            key={item.key}
            className="group relative"
            draggable={renamingKey !== item.key}
            onDragStart={(e) => setDrag(e, 'item', item.key)}
            onDragEnd={() => setMark(null)}
            onDragOver={(e) => {
              if (!accepts(e)) return
              e.preventDefault()
              setMark({ key: item.key, side: hasDrag(e, 'slides') ? 'after' : dropSide(e, 'y') })
            }}
            onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setMark(null)}
            onDrop={(e) => drop(e, idx)}
            onContextMenu={(e) => openMenu(e, itemMenu(pres.id, item, { isLive, title, go: () => go(item), rename: () => setRenamingKey(item.key) }))}
          >
            {mark?.key === item.key && <span className={`pointer-events-none absolute inset-x-1 z-10 h-0.5 rounded bg-select ${mark.side === 'before' ? 'top-0' : 'bottom-0'}`} />}
            <div
              className={`relative flex h-10 items-center gap-2 overflow-hidden rounded-md pl-3 pr-1.5 ${
                isCurrent ? 'bg-select/15' : 'hover:bg-raised'
              }`}
            >
              <span className="absolute inset-y-1 left-0 w-1 rounded-r" style={{ backgroundColor: kind.color }} />
              {renamingKey === item.key && item.group ? (
                <div className="min-w-0 flex-1">
                  <InlineInput
                    initial={title}
                    label={t('Tên mục')}
                    onDone={(name) => {
                      setRenamingKey(null)
                      if (name && item.group) {
                        commitStep()
                        useStore.getState().updateGroup(pres.id, item.group.id, { title: name })
                      }
                    }}
                  />
                </div>
              ) : (
                <button type="button" onClick={() => go(item)} className="flex min-w-0 flex-1 items-center gap-2 text-left cursor-pointer">
                  <span className="flex-shrink-0 text-muted">{kind.icon}</span>
                  <span className="min-w-0">
                    <span className={`block truncate text-[13px] ${item.slides.every((x) => x.disabled) ? 'text-muted line-through' : 'text-fg'}`}>{title}</span>
                    <span className="block text-2xs text-muted">{t('{n} slide(s)', { n: item.slides.length })}</span>
                  </span>
                </button>
              )}
              {isLive && <span className="rounded bg-live px-1 text-2xs font-bold text-white">LIVE</span>}
              <span className="hidden gap-0.5 group-hover:flex">
                <IconButton size="sm" label={t('Chuyển lên')} icon={<ArrowUp size={12} />} disabled={idx === 0} onClick={() => moveGroup(pres.id, item.key, -1)} />
                <IconButton size="sm" label={t('Chuyển xuống')} icon={<ArrowDown size={12} />} disabled={idx === items.length - 1} onClick={() => moveGroup(pres.id, item.key, 1)} />
                {!isLive && (
                  <IconButton
                    size="sm"
                    tone="danger"
                    label={t('Bỏ khỏi chương trình')}
                    icon={<Trash size={12} />}
                    onClick={() => {
                      commitStep()
                      deleteGroup(pres.id, item.key)
                      useStore.getState().showToast(t('Đã bỏ “{title}” khỏi chương trình', { title }), true)
                    }}
                  />
                )}
              </span>
            </div>
          </li>
        )
      })}
      {menuElement}
    </ol>
  )
}

const ListIcon = () => <MusicNotes size={28} />

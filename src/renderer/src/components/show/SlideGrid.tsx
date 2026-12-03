import { Copy, Plus, Trash } from '@phosphor-icons/react'
import { useEffect, useRef, useState, type DragEvent } from 'react'
import { pathForFile } from '../../api/media'
import { addToService } from '../../hooks/addToService'
import { dropSide, hasDrag, hasFiles, mediaTypeOf, readDrag, setDrag } from '../../helpers/dnd'
import { isContiguous, serviceItems, shownItems } from '../../helpers/serviceItems'
import { useCurrentPresentation } from '../../hooks/useSelectors'
import { useStore } from '../../store'
import { commitStep } from '../../store/history'
import { EmptyState } from '../ui/EmptyState'
import { IconButton } from '../ui/IconButton'
import { useContextMenu } from '../ui/ContextMenu'
import { BulkBar } from './BulkBar'
import { ItemHeader } from './ItemHeader'
import { QuickEditDialog } from './QuickEditDialog'
import { applyAudioCue, applyMediaBackground } from './slideActions'
import { addStack } from './stackActions'
import { slideMenuItems } from './SlideContextMenu'
import { SlideTile } from './SlideTile'

// Where a drag currently hovers: a tile (slide → before/after bar, media → highlight) or the end zone.
type Over = { id: string; side?: 'before' | 'after' } | null
const acceptsNew = (e: DragEvent) => hasDrag(e, 'media') || hasDrag(e, 'song') || hasFiles(e)

// Show mode: every service item's slides as a grid. Click = go live, double click = edit,
// ⌘-click / ⇧-click = select without touching the output (bulk edits in BulkBar).
export function SlideGrid() {
  const pres = useCurrentPresentation()
  const themes = useStore((s) => s.themes)
  const liveSlideId = useStore((s) => s.liveSlideId)
  const currentSlideId = useStore((s) => s.currentSlideId)
  const checkedIds = useStore((s) => s.selectedSlideIds)
  const gridSize = useStore((s) => s.settings.gridSize)
  const contiguous = useStore((s) => isContiguous(s.settings))
  const collapsedItems = useStore((s) => s.collapsedItems)
  const { goLive, setCurrentSlide, setMode, duplicateSlide, deleteSlide, toggleSlideSelection, selectSlideRange, clearSlideSelection } =
    useStore.getState()
  const scrollRef = useRef<HTMLDivElement>(null)
  const { openMenu, menuElement } = useContextMenu()
  const [quick, setQuick] = useState<{ id: string; focus?: 'label' } | null>(null)
  const [over, setOver] = useState<Over>(null)
  const [endOver, setEndOver] = useState(false)
  const clearOver = () => (setOver(null), setEndOver(false))

  // Keep the live slide visible while stepping with the keyboard / remote.
  useEffect(() => {
    if (!liveSlideId) return
    scrollRef.current?.querySelector(`[data-slide-id="${liveSlideId}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [liveSlideId])

  if (!pres) {
    return (
      <div className="h-full" onDragOver={(e) => acceptsNew(e) && e.preventDefault()} onDrop={(e) => acceptsNew(e) && (e.preventDefault(), useStore.getState().showToast('Mở hoặc tạo một buổi nhóm trước'))}>
        <EmptyState icon={<Plus size={36} />} title="Chưa mở buổi nhóm nào" hint="Tạo hoặc chọn một buổi nhóm ở tab Chương trình bên trái." />
      </div>
    )
  }

  const presId = pres.id
  const quickSlide = quick && pres.slides.find((x) => x.id === quick.id)

  // Media / Finder files / a song dropped on empty space or the end zone → new content in this service.
  const dropNew = (e: DragEvent) => {
    e.preventDefault()
    clearOver()
    const st = useStore.getState()
    if (hasDrag(e, 'song')) {
      const song = st.songs.find((x) => x.id === readDrag(e, 'song'))
      if (song) addToService(song.title, (id) => st.addSongToService(id, song))
    } else if (hasDrag(e, 'media')) {
      const item = st.media.find((m) => m.id === readDrag(e, 'media'))
      if (!item) return
      commitStep()
      st.insertMediaSlide(presId, item, null)
      st.showToast(`Đã tạo slide từ “${item.name}”`, true)
    } else if (hasFiles(e)) {
      const files = Array.from(e.dataTransfer.files)
      const ok = files.flatMap((f) => {
        const path = pathForFile(f)
        const type = path ? mediaTypeOf(path) : null
        return type ? [{ name: f.name.replace(/\.[^.]+$/, ''), path, type }] : []
      })
      if (!ok.length) return st.showToast(`Bỏ qua ${files.length} file không hỗ trợ`)
      commitStep()
      st.addMedia(ok)
      useStore.getState().media.slice(-ok.length).forEach((m) => st.insertMediaSlide(presId, m, null))
      st.showToast(files.length > ok.length ? `Đã tạo ${ok.length} slide — bỏ qua ${files.length - ok.length} file không hỗ trợ` : `Đã tạo ${ok.length} slide từ file`, true)
    }
  }

  const all = serviceItems(pres.slides)
  const items = shownItems(all, contiguous, currentSlideId)
  const order = items.flatMap((i) => i.slides.map((s) => s.id))
  let index = 0 // collapsed stacks still count, so tile numbers never shift
  const collapsed = (key: string) => contiguous && collapsedItems.includes(key)

  return (
    <div
      ref={scrollRef}
      className="h-full overflow-y-auto bg-app px-3 pb-6"
      onDragOver={(e) => {
        if (!acceptsNew(e)) return
        e.preventDefault()
        e.dataTransfer.dropEffect = 'copy'
        setOver(null)
        setEndOver(true)
      }}
      onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && clearOver()}
      onDrop={dropNew}
    >
      {items.length === 0 && (
        <EmptyState
          icon={<Plus size={36} />}
          title="Chương trình đang trống"
          hint="Mở tab Thư viện để thêm bài hát, bấm “Kinh Thánh” ở góc dưới để thêm câu Kinh Thánh, hoặc thêm slide trống."
        />
      )}
      {items.map((item, i) => (
        <section key={item.key} id={`item-${item.key}`} className="pt-2">
          <ItemHeader presId={pres.id} item={item} isFirst={all[0] === item} isLast={all[all.length - 1] === item} collapsible={contiguous} collapsed={collapsed(item.key)} />
          {collapsed(item.key) ? (index += item.slides.length, null) : (
          <div className="grid gap-2.5 pt-2.5" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${gridSize}px, 1fr))` }}>
            {item.slides.map((slide) => {
              const n = index++
              return (
                <div
                  key={slide.id}
                  data-slide-id={slide.id}
                  className="relative -m-1 p-1"
                  style={{ contentVisibility: 'auto', containIntrinsicHeight: `auto ${Math.round((gridSize * 9) / 16) + 32}px` }} // skip off-screen tiles; p-1 keeps rings inside the paint clip
                  draggable
                  onDragStart={(e) => setDrag(e, 'slides', checkedIds.includes(slide.id) ? checkedIds : [slide.id])}
                  onDragEnd={clearOver}
                  onDragOver={(e) => {
                    const slides = hasDrag(e, 'slides')
                    if (!slides && !hasDrag(e, 'media')) return
                    e.preventDefault()
                    e.stopPropagation()
                    e.dataTransfer.dropEffect = slides && !e.altKey ? 'move' : 'copy'
                    setEndOver(false)
                    setOver({ id: slide.id, side: slides ? dropSide(e) : undefined })
                  }}
                  onDrop={(e) => {
                    const slides = hasDrag(e, 'slides')
                    if (!slides && !hasDrag(e, 'media')) return
                    e.preventDefault()
                    e.stopPropagation()
                    const side = dropSide(e)
                    clearOver()
                    const st = useStore.getState()
                    if (slides) {
                      const ids = readDrag(e, 'slides')
                      if (!ids.length || (ids.length === 1 && ids[0] === slide.id && !e.altKey)) return
                      commitStep()
                      if (e.altKey) {
                        const copies = pres.slides.filter((x) => ids.includes(x.id))
                        const ids2 = st.pasteSlides(presId, copies, slide.id) // joins the target's item
                        if (side === 'before') st.moveSlides(presId, ids2, slide.id, 'before')
                      } else st.moveSlides(presId, ids, slide.id, side)
                      st.showToast(e.altKey ? `Đã sao chép ${ids.length} slide` : `Đã chuyển ${ids.length} slide`, true)
                    } else {
                      const item = st.media.find((m) => m.id === readDrag(e, 'media'))
                      if (!item) return
                      const target = checkedIds.includes(slide.id) ? checkedIds : [slide.id]
                      if (item.type === 'audio') applyAudioCue(presId, target, item)
                      else applyMediaBackground(presId, target, item)
                    }
                  }}
                >
                  {over?.id === slide.id && (
                    <span
                      aria-hidden
                      className={`pointer-events-none absolute z-10 ${over.side ? `inset-y-0 w-[3px] rounded bg-select ${over.side === 'before' ? 'left-0' : 'right-0'}` : 'inset-0 rounded-md bg-select/25 ring-2 ring-select'}`}
                    />
                  )}
                  <SlideTile
                    slide={slide}
                    themes={themes}
                    index={n}
                    live={slide.id === liveSlideId}
                    selected={slide.id === currentSlideId}
                    checked={checkedIds.includes(slide.id)}
                    onContextMenu={(e) => {
                      const ids = checkedIds.includes(slide.id) ? checkedIds : [slide.id]
                      if (ids.length === 1) useStore.getState().setSlideSelection(ids)
                      openMenu(e, slideMenuItems(presId, slide, ids, (focus) => setQuick({ id: slide.id, focus })))
                    }}
                    onClick={(e) => {
                      if (e.metaKey || e.ctrlKey) return toggleSlideSelection(slide.id)
                      if (e.shiftKey) return selectSlideRange(order, slide.id)
                      if (slide.disabled) return
                      if (checkedIds.length) clearSlideSelection()
                      goLive(slide.id)
                    }}
                    onDoubleClick={() => {
                      setCurrentSlide(slide.id)
                      setMode('edit')
                    }}
                    actions={
                      <>
                        <IconButton size="sm" label="Nhân bản slide" icon={<Copy size={12} />} className="text-white hover:bg-white/20" onClick={() => duplicateSlide(pres.id, slide.id)} />
                        {slide.id !== liveSlideId && (
                          <IconButton
                            size="sm"
                            tone="danger"
                            label="Xóa slide"
                            icon={<Trash size={12} />}
                            className="text-white"
                            onClick={() => {
                              commitStep()
                              deleteSlide(pres.id, slide.id)
                              useStore.getState().showToast('Đã xóa slide', true)
                            }}
                          />
                        )}
                      </>
                    }
                  />
                </div>
              )
            })}
          </div>
          )}
        </section>
      ))}
      <div
        className={`mt-4 flex h-14 w-full items-center justify-center rounded-md border border-dashed text-xs ${endOver ? 'border-select bg-select/10 text-fg' : 'border-line-strong text-muted'}`}
      >
        Thả media vào đây để tạo slide mới
      </div>
      <button
        type="button"
        onClick={() => addStack(pres.id, null)}
        className="mt-2 flex h-10 w-full items-center justify-center gap-2 rounded-md border border-dashed border-line-strong text-xs text-muted cursor-pointer hover:border-select hover:text-fg"
      >
        <Plus size={14} /> Thêm stack mới
      </button>
      {menuElement}
      {quickSlide && <QuickEditDialog presId={presId} slide={quickSlide} focus={quick?.focus} onClose={() => setQuick(null)} />}
      <BulkBar presId={pres.id} />
    </div>
  )
}

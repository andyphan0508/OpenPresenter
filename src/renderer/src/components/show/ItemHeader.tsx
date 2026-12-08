import { ArrowDown, ArrowUp, BookOpenText, CaretDown, CaretRight, Keyboard, MusicNotes, PencilSimple, Plus, Repeat, Square, TextAlignLeft, TextT, Trash } from '@phosphor-icons/react'
import { useState } from 'react'
import { serviceItems, type ServiceItem } from '../../helpers/serviceItems'
import { useStore } from '../../store'
import { commitStep } from '../../store/history'
import { InlineInput } from '../media/InlineInput'
import { useContextMenu } from '../ui/ContextMenu'
import { ThemeSelect } from '../themes/ThemeSelect'
import { IconButton } from '../ui/IconButton'
import { addToStack } from './stackActions'
import { ReflowDialog } from './ReflowDialog'
import { t } from '../../i18n'

const AUTO_OPTIONS = [0, 5, 8, 10, 15, 20, 30, 60]

interface ItemHeaderProps {
  presId: string
  item: ServiceItem
  isFirst: boolean
  isLast: boolean
  collapsed: boolean
}

// Header above each service item in the grid: title, theme, auto-advance, reorder, remove.
export function ItemHeader({ presId, item, isFirst, isLast, collapsed }: ItemHeaderProps) {
  const isLive = useStore((s) => !!s.liveSlideId && item.slides.some((sl) => sl.id === s.liveSlideId))
  const { setGroupTheme, updateGroup, moveGroup, deleteGroup } = useStore.getState()
  const group = item.group
  const themeId = item.slides[0]?.themeId ?? ''
  const auto = group?.autoAdvance
  const [reflow, setReflow] = useState(false)
  const [renaming, setRenaming] = useState(false)
  const { openMenu, menuElement } = useContextMenu()
  const title = group?.title ?? 'Slide'

  const rename = (name: string | null) => {
    setRenaming(false)
    if (!name) return
    commitStep()
    useStore.getState().renameItem(presId, item.key, name)
  }
  const headerMenu = (e: React.MouseEvent) => {
    const st = useStore.getState()
    const keys = serviceItems(st.presentations.find((p) => p.id === presId)?.slides ?? []).map((i) => i.key)
    openMenu(e, [
      { label: t('Đổi tên stack…'), icon: <PencilSimple size={14} />, onSelect: () => setRenaming(true) },
      { label: t('Thêm slide vào stack này'), icon: <Plus size={14} />, onSelect: () => addToStack(presId, item.key) },
      'separator',
      { label: collapsed ? t('Mở rộng stack') : t('Thu gọn stack'), onSelect: () => st.toggleItemCollapsed(item.key) },
      { label: t('Thu gọn tất cả'), onSelect: () => st.setCollapsedItems(keys) },
      { label: t('Mở rộng tất cả'), onSelect: () => st.setCollapsedItems([]) },
      { label: t('Thu gọn các stack khác'), onSelect: () => st.setCollapsedItems(keys.filter((k) => k !== item.key)) }
    ])
  }

  return (
    <div className="sticky top-0 z-10 flex h-8 items-center gap-2 border-b border-line bg-app/95 px-1 backdrop-blur" onContextMenu={headerMenu}>
      <IconButton
        size="sm"
        label={collapsed ? t('Mở rộng stack') : t('Thu gọn stack')}
        aria-expanded={!collapsed}
        icon={collapsed ? <CaretRight size={13} /> : <CaretDown size={13} />}
        onClick={() => useStore.getState().toggleItemCollapsed(item.key)}
      />
      <span className="text-muted">
        {group?.kind === 'bible' ? <BookOpenText size={15} /> : group?.kind === 'text' ? <TextT size={15} /> : group ? <MusicNotes size={15} /> : <Square size={15} />}
      </span>
      {renaming ? (
        <div className="min-w-0 flex-1">
          <InlineInput initial={title} label={t('Tên stack')} onDone={rename} className="w-full max-w-xs" />
        </div>
      ) : (
        <h2 className="min-w-0 flex-1 truncate text-[13px] font-semibold text-fg" title={t('Nhấp đúp để đổi tên')} onDoubleClick={() => setRenaming(true)}>
          {title}
          {collapsed && <span className="ml-2 font-normal text-muted">· {t('{n} slide(s)', { n: item.slides.length })}</span>}
        </h2>
      )}
      {collapsed && isLive && <span className="rounded bg-live px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">LIVE</span>}

      {group && !collapsed && (
        <>
          <ThemeSelect
            aria-label={t('Theme của mục này')}
            value={themeId}
            placeholder={themeId ? undefined : t('Không theme')}
            onChange={(id) => setGroupTheme(presId, group.id, id)}
            className="input h-7 w-44 py-0 text-xs"
          />

          <label className="flex items-center gap-1.5 text-xs text-muted" title={t('Tự chuyển slide sau mỗi N giây (thông báo, lặp lại)')}>
            <Repeat size={14} aria-hidden />
            {t('Tự chuyển')}
            <select
              aria-label={t('Tự chuyển slide')}
              value={auto?.seconds ?? 0}
              onChange={(e) => {
                const seconds = +e.target.value
                updateGroup(presId, group.id, { autoAdvance: seconds ? { seconds, loop: auto?.loop ?? true } : undefined })
              }}
              className="input h-7 w-20 py-0 text-xs"
            >
              {AUTO_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s ? t('{d} giây', { d: s }) : t('Tắt')}
                </option>
              ))}
            </select>
          </label>
          {auto && (
            <label className="flex items-center gap-1 text-xs text-fg-2">
              <input
                type="checkbox"
                checked={auto.loop}
                onChange={(e) => updateGroup(presId, group.id, { autoAdvance: { ...auto, loop: e.target.checked } })}
                className="accent-select"
              />
              {t('Lặp')}
            </label>
          )}
        </>
      )}

      <IconButton size="sm" label={t('Thêm slide vào stack này')} icon={<Plus size={13} />} onClick={() => addToStack(presId, item.key)} />
      <IconButton
        size="sm"
        label={t('Gán phím theo nhãn (ĐK → C, Cầu nối → B, Kết → E…)')}
        icon={<Keyboard size={13} />}
        onClick={() => {
          const { labelItemHotKeys, showToast } = useStore.getState()
          commitStep()
          const n = labelItemHotKeys(presId, item.key)
          showToast(n ? t('Đã gán phím cho {n} slide theo nhãn', { n }) : t('Không có nhãn nào để gán phím (ĐK, Cầu nối, Kết, Intro…)'), !!n)
        }}
      />
      <IconButton size="sm" label={t('Sửa dạng văn bản (Reflow)')} icon={<TextAlignLeft size={13} />} onClick={() => setReflow(true)} />
      <IconButton size="sm" label={t('Chuyển lên')} icon={<ArrowUp size={13} />} disabled={isFirst} onClick={() => moveGroup(presId, item.key, -1)} />
      <IconButton size="sm" label={t('Chuyển xuống')} icon={<ArrowDown size={13} />} disabled={isLast} onClick={() => moveGroup(presId, item.key, 1)} />
      <IconButton
        size="sm"
        tone="danger"
        label={isLive ? t('Đang chiếu — xóa màn hình (F1) trước khi bỏ mục này') : t('Bỏ khỏi chương trình')}
        icon={<Trash size={13} />}
        disabled={isLive}
        onClick={() => {
          commitStep()
          deleteGroup(presId, item.key)
          useStore.getState().showToast(t('Đã bỏ “{title}” khỏi chương trình', { title: group?.title ?? 'Slide' }), true)
        }}
      />
      {menuElement}
      {reflow && <ReflowDialog presId={presId} item={item} onClose={() => setReflow(false)} />}
    </div>
  )
}

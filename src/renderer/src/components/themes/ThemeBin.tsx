import { Copy, MagnifyingGlass, PencilSimple, Plus, Trash } from '@phosphor-icons/react'
import { useMemo, useState } from 'react'
import { DEFAULT_THEMES } from '../../constants/defaults'
import { setDrag } from '../../helpers/dnd'
import { itemOfSlide } from '../../helpers/serviceItems'
import { sampleSlide } from '../../helpers/themeSample'
import { filterThemes, themeDeleteBlock } from '../../helpers/themeFolders'
import { useCurrentPresentation } from '../../hooks/useSelectors'
import { useStore } from '../../store'
import { commitStep } from '../../store/history'
import type { Theme } from '../../types'
import { InlineInput } from '../media/InlineInput'
import { SlideView } from '../slides/SlideView'
import { Button } from '../ui/Button'
import { useContextMenu } from '../ui/ContextMenu'
import { EmptyState } from '../ui/EmptyState'
import { IconButton } from '../ui/IconButton'
import { ThemeEditorDialog } from './ThemeEditorDialog'
import { ThemeSidebar, type ThemeFolderSel } from './ThemeSidebar'

// Theme bin (ProPresenter style): folders on the left, searchable tiles on the right.
// Click a tile = apply to the selected service item; right-click / hover icons for the rest.
export function ThemeBin() {
  const themes = useStore((s) => s.themes)
  const folders = useStore((s) => s.themeFolders)
  const currentSlideId = useStore((s) => s.currentSlideId)
  const settings = useStore((s) => s.settings)
  const pres = useCurrentPresentation()
  const [folder, setFolder] = useState<ThemeFolderSel>('all')
  const [query, setQuery] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [renamingTheme, setRenamingTheme] = useState<string | null>(null)
  const [renamingFolder, setRenamingFolder] = useState<string | null>(null)
  const { openMenu, menuElement } = useContextMenu()
  const samples = useMemo(() => Object.fromEntries(themes.map((t) => [t.id, sampleSlide(t.id)])), [themes])

  const item = pres && currentSlideId ? itemOfSlide(pres.slides, currentSlideId) : undefined
  const target = item?.group
  const shown = filterThemes(themes, folder === 'none' ? null : folder, query)

  const act = () => useStore.getState()
  const apply = (t: Theme) => {
    if (!pres || !target) return
    commitStep()
    act().setGroupTheme(pres.id, target.id, t.id)
  }
  const create = () => {
    commitStep()
    setEditingId(act().createTheme(folder === 'all' || folder === 'none' ? undefined : folder))
  }
  const duplicate = (t: Theme) => {
    commitStep()
    setEditingId(act().duplicateTheme(t.id))
  }
  const remove = (t: Theme) => {
    commitStep()
    const reason = act().deleteTheme(t.id)
    act().showToast(reason ?? `Đã xóa theme “${t.name}”`, !reason)
  }
  const setDefault = (kind: 'songThemeId' | 'bibleThemeId', t: Theme) => act().updateSettings({ [kind]: t.id })

  const menuFor = (t: Theme) => {
    const block = themeDeleteBlock(t.id, settings)
    return [
      { label: target ? `Áp dụng cho “${target.title}”` : 'Áp dụng (chưa chọn mục)', disabled: !target, onSelect: () => apply(t) },
      'separator' as const,
      { label: 'Sửa…', icon: <PencilSimple size={14} />, onSelect: () => setEditingId(t.id) },
      { label: 'Đổi tên', onSelect: () => setRenamingTheme(t.id) },
      { label: 'Nhân bản', icon: <Copy size={14} />, onSelect: () => duplicate(t) },
      {
        label: 'Chuyển vào thư mục',
        submenu: [
          { label: 'Chưa phân loại', checked: !t.folderId, onSelect: () => (commitStep(), act().moveThemes([t.id], null)) },
          ...folders.map((f) => ({ label: f.name, checked: t.folderId === f.id, onSelect: () => (commitStep(), act().moveThemes([t.id], f.id)) }))
        ]
      },
      'separator' as const,
      { label: 'Đặt mặc định cho bài hát', checked: settings.songThemeId === t.id, onSelect: () => setDefault('songThemeId', t) },
      { label: 'Đặt mặc định cho Kinh Thánh', checked: settings.bibleThemeId === t.id, onSelect: () => setDefault('bibleThemeId', t) },
      'separator' as const,
      {
        label: 'Xóa',
        icon: <Trash size={14} />,
        danger: true,
        disabled: !!block,
        hint: block ? (DEFAULT_THEMES.some((d) => d.id === t.id) ? 'theme có sẵn' : 'đang là mặc định') : undefined,
        onSelect: () => remove(t)
      }
    ]
  }

  return (
    <div className="flex h-full">
      <ThemeSidebar themes={themes} folders={folders} selected={folder} onSelect={setFolder} renaming={renamingFolder} setRenaming={setRenamingFolder} />
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-2 px-3 py-2">
          <label className="relative w-52">
            <MagnifyingGlass size={13} className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.stopPropagation()} // typing must never trigger show shortcuts
              placeholder="Tìm theme…"
              aria-label="Tìm theme"
              className="input h-7 w-full py-0 pl-7 text-xs"
            />
          </label>
          <p className="min-w-0 flex-1 truncate text-2xs text-muted">
            {target ? (
              <>Bấm một theme để áp dụng cho <strong className="text-fg">{target.title}</strong></>
            ) : (
              'Chọn một slide bài hát / Kinh Thánh trong chương trình để áp dụng theme.'
            )}
          </p>
          <Button size="sm" icon={<Plus size={12} />} onClick={create}>Theme mới</Button>
        </div>
        {shown.length === 0 ? (
          <EmptyState
            icon={<MagnifyingGlass size={28} />}
            title={query ? 'Không tìm thấy theme' : 'Thư mục trống'}
            hint={query ? `Không có theme nào khớp “${query}”.` : 'Kéo theme vào thư mục này, hoặc tạo theme mới.'}
            action={!query && <Button size="sm" onClick={create}>Theme mới</Button>}
          />
        ) : (
          <ul className="grid flex-1 auto-rows-max content-start gap-3 overflow-y-auto px-3 pb-3" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))' }}>
            {shown.map((t) => {
              const active = item?.slides[0]?.themeId === t.id
              const block = themeDeleteBlock(t.id, settings)
              return (
                <li
                  key={t.id}
                  draggable={renamingTheme !== t.id}
                  onDragStart={(e) => setDrag(e, 'theme', t.id)}
                  onContextMenu={(e) => openMenu(e, menuFor(t))}
                  className={`group relative overflow-hidden rounded-md ${active ? 'ring-2 ring-select' : 'ring-1 ring-line-strong hover:ring-fg-2'}`}
                >
                  <button
                    type="button"
                    disabled={!target}
                    title={target ? undefined : 'Chọn một mục bài hát / Kinh Thánh để áp dụng'}
                    aria-label={`Áp theme ${t.name}`}
                    onClick={() => apply(t)}
                    className="block w-full text-left cursor-pointer disabled:cursor-default"
                  >
                    <SlideView slide={samples[t.id]} themes={themes} />
                  </button>
                  <div className="flex h-7 items-center gap-1 bg-surface px-2 text-xs text-fg">
                    {renamingTheme === t.id ? (
                      <InlineInput
                        initial={t.name}
                        label="Tên theme"
                        onDone={(n) => {
                          setRenamingTheme(null)
                          if (n) (commitStep(), act().updateTheme(t.id, { name: n }))
                        }}
                      />
                    ) : (
                      <span className="min-w-0 flex-1 truncate" title="Bấm đúp để đổi tên" onDoubleClick={() => setRenamingTheme(t.id)}>{t.name}</span>
                    )}
                    {settings.songThemeId === t.id && <span className="rounded bg-live/20 px-1 text-2xs text-live">Bài hát</span>}
                    {settings.bibleThemeId === t.id && <span className="rounded bg-select/20 px-1 text-2xs text-select">Kinh Thánh</span>}
                  </div>
                  <div className="absolute right-1 top-1 hidden gap-0.5 rounded bg-black/60 group-hover:flex group-focus-within:flex">
                    <IconButton size="sm" label="Sửa theme" icon={<PencilSimple size={12} />} className="text-white hover:bg-white/20" onClick={() => setEditingId(t.id)} />
                    <IconButton size="sm" label="Nhân bản theme" icon={<Copy size={12} />} className="text-white hover:bg-white/20" onClick={() => duplicate(t)} />
                    <IconButton size="sm" tone="danger" label={block ? `Không thể xóa: ${block}` : 'Xóa theme'} icon={<Trash size={12} />} className="text-white" onClick={() => remove(t)} />
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
      {menuElement}
      {editingId && (
        <ThemeEditorDialog
          themeId={editingId}
          onClose={() => setEditingId(null)}
          footer={
            <>
              <Button size="sm" onClick={() => act().updateSettings({ songThemeId: editingId })}>Mặc định cho bài hát</Button>
              <Button size="sm" onClick={() => act().updateSettings({ bibleThemeId: editingId })}>Mặc định cho Kinh Thánh</Button>
            </>
          }
        />
      )}
    </div>
  )
}

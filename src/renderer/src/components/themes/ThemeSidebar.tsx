import { FolderSimple, Plus } from '@phosphor-icons/react'
import { useState, type DragEvent } from 'react'
import { hasDrag, readDrag } from '../../helpers/dnd'
import { t } from '../../i18n'
import { useStore } from '../../store'
import { commitStep } from '../../store/history'
import type { Theme, ThemeFolder } from '../../types'
import { InlineInput } from '../media/InlineInput'
import { useContextMenu } from '../ui/ContextMenu'

// Folder selection: 'all', a folder id, or 'none' (uncategorized).
export type ThemeFolderSel = 'all' | 'none' | (string & {})

// Left column of the theme bin: all / folders / uncategorized. Drop a theme tile on a row to move it.
export function ThemeSidebar({ themes, folders, selected, onSelect, renaming, setRenaming }: {
  themes: Theme[]
  folders: ThemeFolder[]
  selected: ThemeFolderSel
  onSelect: (s: ThemeFolderSel) => void
  renaming: string | null
  setRenaming: (id: string | null) => void
}) {
  const { openMenu, menuElement } = useContextMenu()
  const [dropOn, setDropOn] = useState<string | null>(null)
  const known = new Set(folders.map((f) => f.id))

  const drop = (e: DragEvent, sel: ThemeFolderSel) => {
    setDropOn(null)
    if (!hasDrag(e, 'theme')) return
    e.preventDefault()
    commitStep()
    useStore.getState().moveThemes([readDrag(e, 'theme')], sel === 'none' ? null : sel)
  }

  const row = (sel: ThemeFolderSel, label: string, count: number, folder?: ThemeFolder) => (
    <li key={sel}>
      {folder && renaming === folder.id ? (
        <div className="px-1 py-0.5">
          <InlineInput
            initial={folder.name}
            label={t('Tên thư mục')}
            onDone={(n) => {
              setRenaming(null)
              if (n) {
                commitStep()
                useStore.getState().renameThemeFolder(folder.id, n)
              }
            }}
          />
        </div>
      ) : (
        <button
          type="button"
          aria-pressed={selected === sel}
          onClick={() => onSelect(sel)}
          onDoubleClick={folder ? () => setRenaming(folder.id) : undefined}
          onContextMenu={
            folder
              ? (e) =>
                  openMenu(e, [
                    { label: t('Đổi tên…'), onSelect: () => setRenaming(folder.id) },
                    'separator',
                    {
                      label: t('Xóa thư mục'),
                      danger: true,
                      hint: count ? t('theme về Chưa phân loại') : undefined,
                      onSelect: () => {
                        commitStep()
                        useStore.getState().deleteThemeFolder(folder.id)
                        if (selected === folder.id) onSelect('all')
                      }
                    }
                  ])
              : undefined
          }
          onDragOver={(e) => hasDrag(e, 'theme') && (e.preventDefault(), setDropOn(sel))}
          onDragLeave={() => setDropOn((d) => (d === sel ? null : d))}
          onDrop={(e) => drop(e, sel)}
          title={folder ? t('Bấm đúp để đổi tên') : undefined}
          className={`flex h-7 w-full items-center gap-2 rounded-md px-2 text-left text-xs cursor-pointer ${
            dropOn === sel ? 'bg-select/25 text-fg ring-1 ring-select' : selected === sel ? 'bg-select/15 text-fg' : 'text-fg-2 hover:bg-raised'
          }`}
        >
          {sel !== 'all' && <FolderSimple size={13} className="flex-shrink-0 text-muted" />}
          <span className="min-w-0 flex-1 truncate">{label}</span>
          <span className="text-2xs text-muted">{count}</span>
        </button>
      )}
    </li>
  )

  return (
    <div className="flex w-44 flex-shrink-0 flex-col border-r border-line">
      <ul className="flex-1 space-y-0.5 overflow-y-auto p-1.5" aria-label={t('Thư mục theme')}>
        {row('all', t('Tất cả theme'), themes.length)}
        <li role="separator" className="my-1 border-th border-line" />
        {folders.map((f) => row(f.id, f.name, themes.filter((th) => th.folderId === f.id).length, f))}
        {row('none', t('Chưa phân loại'), themes.filter((th) => !th.folderId || !known.has(th.folderId)).length)}
      </ul>
      <button
        type="button"
        onClick={() => {
          commitStep()
          const id = useStore.getState().addThemeFolder(t('Thư mục mới'))
          onSelect(id)
          setRenaming(id)
        }}
        className="m-1.5 flex h-7 items-center gap-1.5 rounded-md px-2 text-xs text-fg-2 cursor-pointer hover:bg-raised hover:text-fg"
      >
        <Plus size={12} /> {t('Thư mục mới')}
      </button>
      {menuElement}
    </div>
  )
}

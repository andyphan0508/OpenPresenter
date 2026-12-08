import { CalendarBlank, CloudArrowDown, Copy, FilePpt, PencilSimple, Plus, Trash } from '@phosphor-icons/react'
import { useState } from 'react'
import { nextSunday, serviceName } from '../../helpers/serviceDates'
import { useStore } from '../../store'
import { commitStep } from '../../store/history'
import { useContextMenu } from '../ui/ContextMenu'
import { IconButton } from '../ui/IconButton'
import { OutlineSection } from '../layout/OutlineSection'
import { ProgramSyncDialog } from './ProgramSyncDialog'
import { t } from '../../i18n'

function NameInput({ initial, onDone }: { initial: string; onDone: (name: string | null) => void }) {
  const [value, setValue] = useState(initial)
  return (
    <input
      autoFocus
      value={value}
      aria-label={t('Tên chương trình')}
      onChange={(e) => setValue(e.target.value)}
      onBlur={() => onDone(value.trim() || null)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') onDone(value.trim() || null)
        if (e.key === 'Escape') onDone(null)
      }}
      className="input h-7 py-0"
    />
  )
}

// Services (ProPresenter "playlists"): create, pick, rename, delete.
export function PresentationList() {
  const presentations = useStore((s) => s.presentations)
  const currentId = useStore((s) => s.currentPresentationId)
  const { createPresentation, renamePresentation, deletePresentation, duplicatePresentation } = useStore.getState()
  const setCurrentPresentation = (id: string) => {
    useStore.getState().setCurrentPresentation(id)
    useStore.getState().setLeftTab('service')
  }
  const leftTab = useStore((s) => s.leftTab)
  const [creating, setCreating] = useState(false)
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [syncing, setSyncing] = useState(false)
  const openDialog = useStore((s) => s.openDialog)
  const { openMenu, menuElement } = useContextMenu()
  const liveId = useStore((s) => s.livePresentationId)
  const sorted = [...presentations].sort((a, b) => b.createdAt.localeCompare(a.createdAt))

  const menuFor = (p: (typeof presentations)[number]) => [
    { label: t('Mở'), onSelect: () => setCurrentPresentation(p.id) },
    { label: t('Đổi tên…'), icon: <PencilSimple size={14} />, onSelect: () => setRenamingId(p.id) },
    {
      label: t('Nhân bản'),
      icon: <Copy size={14} />,
      onSelect: () => {
        commitStep()
        duplicatePresentation(p.id)
        useStore.getState().showToast(t('Đã nhân bản “{name}”', { name: p.name }), true)
      }
    },
    'separator' as const,
    {
      label: p.id === liveId ? t('Đang chiếu — không xóa được') : t('Xóa'),
      icon: <Trash size={14} />,
      danger: true,
      disabled: p.id === liveId,
      onSelect: () => {
        commitStep()
        deletePresentation(p.id)
        useStore.getState().showToast(t('Đã xóa buổi nhóm “{name}”', { name: p.name }), true)
      }
    }
  ]

  const defaultName = () => serviceName(nextSunday(new Date()))

  return (
    <OutlineSection
      title={t('Chương trình')}
      actions={
        <>
          <IconButton size="sm" label={t('Tải chương trình tuần từ dashboard')} icon={<CloudArrowDown size={14} />} onClick={() => setSyncing(true)} />
          <IconButton size="sm" label={t('Nhập PowerPoint (.pptx)')} icon={<FilePpt size={14} />} onClick={() => openDialog('pptx')} />
          <IconButton size="sm" label={t('Tạo chương trình mới')} icon={<Plus size={14} />} onClick={() => setCreating(true)} />
        </>
      }
    >
      {syncing && <ProgramSyncDialog onClose={() => setSyncing(false)} />}
      <ul className="px-1.5 pb-2">
        {creating && (
          <li className="px-1.5 py-1">
            <NameInput
              initial={defaultName()}
              onDone={(name) => {
                if (name) (createPresentation(name), useStore.getState().setLeftTab('service'))
                setCreating(false)
              }}
            />
          </li>
        )}
        {presentations.length === 0 && !creating && (
          <li>
            <button
              type="button"
              onClick={() => setCreating(true)}
              className="m-1.5 w-[calc(100%-12px)] rounded-md border border-dashed border-line-strong px-3 py-3 text-xs text-muted cursor-pointer hover:border-select hover:text-fg"
            >
              {t('+ Tạo chương trình đầu tiên')}
            </button>
          </li>
        )}
        {sorted.map((p) => (
          <li key={p.id} className="group">
            {renamingId === p.id ? (
              <div className="px-1.5 py-1">
                <NameInput
                  initial={p.name}
                  onDone={(name) => {
                    if (name) renamePresentation(p.id, name)
                    setRenamingId(null)
                  }}
                />
              </div>
            ) : (
              <div
                onContextMenu={(e) => openMenu(e, menuFor(p))}
                className={`flex h-10 items-center gap-2 rounded-md px-2 text-[13px] ${
                  p.id === currentId && leftTab === 'service' ? 'bg-select/15 text-fg' : 'text-fg-2 hover:bg-raised'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setCurrentPresentation(p.id)}
                  onDoubleClick={() => setRenamingId(p.id)}
                  className="flex min-w-0 flex-1 items-center gap-2 text-left cursor-pointer"
                >
                  <CalendarBlank size={14} className="flex-shrink-0 text-muted" />
                  <span className="min-w-0">
                    <span className="block truncate">{p.name}</span>
                    {/* Creation date — skipped when the name already carries it ("Chúa Nhật 15/11/2026"). */}
                    {!p.name.includes(new Date(p.createdAt).toLocaleDateString('vi-VN')) && (
                      <span className="block text-2xs text-muted">{t('Tạo {date}', { date: new Date(p.createdAt).toLocaleDateString('vi-VN') })}</span>
                    )}
                  </span>
                </button>
                <span className="text-2xs text-muted group-hover:hidden">{p.slides.length}</span>
                <span className="hidden gap-0.5 group-hover:flex">
                  <IconButton size="sm" label={t('Đổi tên')} icon={<PencilSimple size={12} />} onClick={() => setRenamingId(p.id)} />
                  <IconButton
                    size="sm"
                    label={t('Nhân bản buổi nhóm')}
                    icon={<Copy size={12} />}
                    onClick={() => {
                      commitStep()
                      duplicatePresentation(p.id)
                      useStore.getState().showToast(t('Đã nhân bản “{name}”', { name: p.name }), true)
                    }}
                  />
                  {p.id !== liveId && (
                    <IconButton
                      size="sm"
                      tone="danger"
                      label={t('Xóa chương trình')}
                      icon={<Trash size={12} />}
                      onClick={() => {
                        commitStep()
                        deletePresentation(p.id)
                        useStore.getState().showToast(t('Đã xóa buổi nhóm “{name}”', { name: p.name }), true)
                      }}
                    />
                  )}
                </span>
              </div>
            )}
          </li>
        ))}
      </ul>
      {menuElement}
    </OutlineSection>
  )
}

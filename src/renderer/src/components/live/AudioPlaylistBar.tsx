import { DotsThree, MusicNotesPlus, Plus } from '@phosphor-icons/react'
import { useState } from 'react'
import { pickMediaFiles } from '../../api/media'
import { addAudioFiles } from '../../hooks/addAudioFiles'
import { useStore } from '../../store'
import { commitStep } from '../../store/history'
import type { AudioPlaylist } from '../../types'
import { InlineInput } from '../media/InlineInput'
import { useContextMenu } from '../ui/ContextMenu'
import { IconButton } from '../ui/IconButton'
import { t } from '../../i18n'

interface Props {
  playlists: AudioPlaylist[]
  selected: AudioPlaylist | undefined
  onSelect: (id: string) => void
}

// Playlist picker + "new" + "⋯" menu (rename / delete) + "add tracks" (picker → media bin + playlist).
export function AudioPlaylistBar({ playlists, selected, onSelect }: Props) {
  const [renaming, setRenaming] = useState(false)
  const { openMenu, menuElement } = useContextMenu()

  const create = () => {
    commitStep()
    onSelect(useStore.getState().createAudioPlaylist())
    setRenaming(true)
  }
  const menu = (e: React.MouseEvent) =>
    selected &&
    openMenu(e, [
      { label: t('Đổi tên…'), onSelect: () => setRenaming(true) },
      {
        label: t('Xóa playlist'),
        danger: true,
        onSelect: () => {
          commitStep()
          useStore.getState().deleteAudioPlaylist(selected.id)
        }
      }
    ])
  const add = async () => {
    const n = addAudioFiles(await pickMediaFiles(false, false, true), selected?.id ?? null)
    if (!selected && n) onSelect(useStore.getState().audioPlaylists.at(-1)!.id)
  }

  return (
    <div className="flex items-center gap-1 px-3 pt-1" onContextMenu={menu}>
      {renaming && selected ? (
        <InlineInput
          initial={selected.name}
          label={t('Tên playlist')}
          className="min-w-0 flex-1"
          onDone={(name) => {
            setRenaming(false)
            if (!name) return
            commitStep()
            useStore.getState().renameAudioPlaylist(selected.id, name)
          }}
        />
      ) : (
        <select
          aria-label="Playlist"
          value={selected?.id ?? ''}
          disabled={!playlists.length}
          onChange={(e) => onSelect(e.target.value)}
          onKeyDown={(e) => e.stopPropagation()}
          className="input h-6 min-w-0 flex-1 py-0 text-xs"
        >
          {!playlists.length && <option value="">{t('Chưa có playlist')}</option>}
          {playlists.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} ({p.items.length})
            </option>
          ))}
        </select>
      )}
      <IconButton size="sm" label={t('Playlist mới')} icon={<Plus size={14} />} onClick={create} />
      <IconButton size="sm" label={t('Thêm bài…')} icon={<MusicNotesPlus size={14} />} onClick={add} />
      <IconButton size="sm" label={t('Tùy chọn playlist')} icon={<DotsThree size={14} weight="bold" />} disabled={!selected} onClick={menu} />
      {menuElement}
    </div>
  )
}

import { MusicNotes, SpeakerHigh } from '@phosphor-icons/react'
import { useState, type DragEvent } from 'react'
import { pathForFile } from '../../api/media'
import { moveItem } from '../../helpers/audioQueue'
import { dropSide, hasDrag, hasFiles, readDrag, setDrag } from '../../helpers/dnd'
import { addAudioFiles } from '../../hooks/addAudioFiles'
import { useStore } from '../../store'
import { commitStep } from '../../store/history'
import type { AudioPlaylist } from '../../types'
import { useContextMenu } from '../ui/ContextMenu'
import { t } from '../../i18n'

const accepts = (e: DragEvent) => hasDrag(e, 'audiotrack') || hasDrag(e, 'media') || hasFiles(e)

// Tracks of one playlist: double-click / Enter plays from there, drag to reorder, drop bin items or Finder files to add.
export function AudioTrackList({ playlist, playing }: { playlist: AudioPlaylist; playing: boolean }) {
  const media = useStore((s) => s.media)
  const liveId = useStore((s) => s.liveAudioId)
  const queue = useStore((s) => s.audioQueue)
  const [overAt, setOverAt] = useState<number | null>(null) // insertion position being hovered
  const { openMenu, menuElement } = useContextMenu()
  const current = queue?.playlistId === playlist.id ? queue.index : -1
  const end = playlist.items.length

  const drop = (e: DragEvent, at: number) => {
    e.preventDefault()
    e.stopPropagation()
    setOverAt(null)
    const st = useStore.getState()
    if (hasDrag(e, 'audiotrack')) {
      const from = Number(readDrag(e, 'audiotrack'))
      if (Number.isNaN(from)) return
      commitStep()
      st.setAudioPlaylistItems(playlist.id, moveItem(playlist.items, from, at))
    } else if (hasDrag(e, 'media')) {
      const id = readDrag(e, 'media')
      if (!media.some((m) => m.id === id && m.type === 'audio')) return st.showToast(t('Chỉ thêm được âm thanh vào playlist'))
      commitStep()
      st.addToAudioPlaylist(playlist.id, [id], at)
    } else if (hasFiles(e)) {
      const files = Array.from(e.dataTransfer.files).map((f) => ({ name: f.name, path: pathForFile(f) }))
      const n = addAudioFiles(files, playlist.id, at)
      st.showToast(n ? t('Đã thêm {n} bài vào “{name}”', { n, name: playlist.name }) : t('Chỉ thêm được file âm thanh'), !!n)
    }
  }
  const hover = (e: DragEvent, at: number) => {
    if (!accepts(e)) return
    e.preventDefault()
    e.stopPropagation()
    setOverAt(at)
  }

  return (
    <ul
      className="min-h-0 flex-1 overflow-y-auto py-0.5"
      aria-label={t('Bài trong {name}', { name: playlist.name })}
      onDragOver={(e) => hover(e, end)}
      onDragLeave={() => setOverAt(null)}
      onDrop={(e) => drop(e, end)}
    >
      {!end && <li className="px-4 py-6 text-center text-2xs text-muted">{t('Playlist trống. Kéo bài âm thanh từ Thư viện media vào đây, hoặc bấm “Thêm bài…”.')}</li>}
      {playlist.items.map((id, i) => {
        const m = media.find((x) => x.id === id && x.type === 'audio')
        const now = i === current && liveId === id
        const play = () => useStore.getState().playAudioPlaylist(playlist.id, i)
        return (
          <li
            key={`${id}-${i}`}
            tabIndex={0}
            draggable
            aria-current={now}
            title={m ? m.name : t('Bài đã bị xóa khỏi thư viện')}
            onDragStart={(e) => setDrag(e, 'audiotrack', String(i))}
            onDragOver={(e) => hover(e, dropSide(e, 'y') === 'before' ? i : i + 1)}
            onDrop={(e) => drop(e, dropSide(e, 'y') === 'before' ? i : i + 1)}
            onDoubleClick={play}
            onKeyDown={(e) => e.key === 'Enter' && play()}
            onContextMenu={(e) =>
              openMenu(e, [
                { label: t('Phát từ bài này'), icon: <MusicNotes size={14} />, disabled: !m, onSelect: play },
                'separator',
                {
                  label: t('Bỏ khỏi playlist'),
                  danger: true,
                  onSelect: () => {
                    commitStep()
                    useStore.getState().setAudioPlaylistItems(playlist.id, playlist.items.filter((_, k) => k !== i))
                  }
                }
              ])
            }
            className={`relative flex cursor-default items-center gap-2 px-3 py-1 text-xs outline-none hover:bg-raised focus-visible:bg-raised ${now ? 'bg-live/10 text-live' : m ? 'text-fg-2' : 'text-faint line-through'}`}
          >
            {overAt === i && <span className="pointer-events-none absolute inset-x-1 top-0 h-0.5 rounded bg-select" />}
            {overAt === i + 1 && i === end - 1 && <span className="pointer-events-none absolute inset-x-1 bottom-0 h-0.5 rounded bg-select" />}
            <span className="flex w-4 flex-shrink-0 justify-end font-mono text-2xs tabular-nums">
              {now ? <SpeakerHigh size={12} weight="fill" className={playing ? 'animate-pulse' : ''} /> : i + 1}
            </span>
            <span className="min-w-0 flex-1 truncate">{m?.name ?? t('Không tìm thấy')}</span>
          </li>
        )
      })}
      {menuElement}
    </ul>
  )
}

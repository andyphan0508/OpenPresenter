import { ImageSquare, Lightning, MusicNotes, Star, VideoCamera } from '@phosphor-icons/react'
import { useState } from 'react'
import { mediaUrl } from '../../api/media'
import { colorTag } from '../../constants/colorTags'
import { setDrag } from '../../helpers/dnd'
import { usePosterUrl } from '../../helpers/videoPoster'
import { t } from '../../i18n'
import { isHeavy, perfLabel } from '../../helpers/videoPerf'
import { useStore } from '../../store'
import type { MediaItem } from '../../types'
import { useContextMenu } from '../ui/ContextMenu'
import { InlineInput } from './InlineInput'
import { mediaMenu } from './mediaMenu'

// Whole media letterboxed in the square (object-contain); video = cached poster still, audio = big note.
function Thumb({ m, live }: { m: MediaItem; live: boolean }) {
  if (m.type === 'audio') {
    return (
      <div className="absolute inset-0 flex items-center justify-center bg-raised text-fg-2">
        <MusicNotes size="42%" weight={live ? 'fill' : 'regular'} className={live ? 'text-live' : ''} />
      </div>
    )
  }
  return m.type === 'video' ? <VideoThumb url={mediaUrl(m.path)} /> : <img src={mediaUrl(m.path)} alt="" loading="lazy" decoding="async" draggable={false} className="absolute inset-0 h-full w-full object-contain" />
}

function VideoThumb({ url }: { url: string }) {
  const poster = usePosterUrl(url)
  if (!poster) return poster === null ? <VideoCamera size="30%" className="absolute inset-0 m-auto text-fg-2" /> : null
  return <img src={poster} alt="" draggable={false} className="absolute inset-0 h-full w-full object-contain" />
}

// One thumbnail: click puts it on the media layer, right-click menu, drag onto the service order.
export function MediaTile({ m }: { m: MediaItem }) {
  const audio = m.type === 'audio'
  const live = useStore((s) => (audio ? s.liveAudioId === m.id : s.liveMediaId === m.id))
  const isLogo = useStore((s) => s.settings.logoMediaId === m.id)
  const [renaming, setRenaming] = useState(false)
  const { openMenu, menuElement } = useContextMenu()
  const tag = colorTag(m.tag)

  return (
    <li
      draggable={!renaming}
      onDragStart={(e) => setDrag(e, 'media', m.id, 'copy')}
      onContextMenu={(e) => openMenu(e, mediaMenu(m, () => setRenaming(true)))}
      className={`relative overflow-hidden rounded-md bg-black ${live ? 'ring-[3px] ring-live' : 'ring-1 ring-line-strong hover:ring-fg-2'}`}
    >
      <button type="button" onClick={() => (audio ? useStore.getState().setLiveAudio(live ? null : m.id) : useStore.getState().setLiveMedia(live ? null : m.id))} aria-pressed={live} title={m.name} className="block w-full cursor-pointer text-left">
        <div className="relative aspect-square bg-black">
          <Thumb m={m} live={live} />
          <span className="absolute left-1 top-1 flex items-center gap-1">
            {tag && <span className="h-2.5 w-2.5 rounded-full ring-1 ring-black/40" style={{ backgroundColor: tag.color }} />}
            <span className="rounded bg-black/60 px-1 text-[9px] font-bold text-white">{audio ? t('♪ AUDIO') : m.role === 'foreground' ? 'FG' : 'BG'}</span>
          </span>
          {isHeavy(m) && !m.originalPath && m.perf && (
            <span
              title={t('Video {perf} giải mã bằng CPU trên máy này — có thể giật trên máy yếu. Chuột phải → Tối ưu cho máy yếu', { perf: perfLabel(m.perf) })}
              className="absolute bottom-1 left-1 flex items-center gap-0.5 rounded bg-amber-500 px-1 text-[9px] font-bold text-black"
            >
              <Lightning size={10} weight="fill" /> {t('Nặng')}
            </span>
          )}
          <span className="absolute right-1 top-1 flex items-center gap-1 text-white">
            {isLogo && !audio && <Star size={12} weight="fill" className="text-yellow-400" aria-label="Logo" />}
            {m.type === 'video' && <VideoCamera size={12} />}
          </span>
        </div>
        {!renaming && (
          <span className="flex h-6 items-center gap-1.5 bg-surface px-2 text-2xs text-fg-2">
            {audio ? <MusicNotes size={12} className="flex-shrink-0" /> : m.type === 'video' ? <VideoCamera size={12} className="flex-shrink-0" /> : <ImageSquare size={12} className="flex-shrink-0" />}
            <span className="min-w-0 truncate">{m.name}</span>
            {live && <span className="ml-auto flex-shrink-0 font-bold text-live">{audio ? t('PHÁT') : 'LIVE'}</span>}
          </span>
        )}
      </button>
      {renaming && (
        <div className="bg-surface p-0.5">
          <InlineInput
            initial={m.name}
            label={t('Tên media')}
            onDone={(name) => {
              setRenaming(false)
              if (name) useStore.getState().updateMedia(m.id, { name })
            }}
          />
        </div>
      )}
      {menuElement}
    </li>
  )
}

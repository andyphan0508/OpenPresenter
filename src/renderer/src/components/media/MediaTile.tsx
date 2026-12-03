import { ImageSquare, Lightning, MusicNotes, Star, VideoCamera } from '@phosphor-icons/react'
import { useState } from 'react'
import { mediaBackground } from '../../api/media'
import { colorTag } from '../../constants/colorTags'
import { setDrag } from '../../helpers/dnd'
import { isHeavy, perfLabel } from '../../helpers/videoPerf'
import { useStore } from '../../store'
import type { MediaItem } from '../../types'
import { BackgroundLayer } from '../slides/BackgroundLayer'
import { useContextMenu } from '../ui/ContextMenu'
import { InlineInput } from './InlineInput'
import { mediaMenu } from './mediaMenu'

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
      <button type="button" onClick={() => (audio ? useStore.getState().setLiveAudio(live ? null : m.id) : useStore.getState().setLiveMedia(live ? null : m.id))} aria-pressed={live} className="block w-full cursor-pointer text-left">
        <div className="relative aspect-video">
          {audio ? (
            <div className="absolute inset-0 flex items-center justify-center bg-raised text-fg-2">
              <MusicNotes size={32} weight={live ? 'fill' : 'regular'} className={live ? 'text-live' : ''} />
            </div>
          ) : (
            <BackgroundLayer bg={mediaBackground(m)} play={false} />
          )}
          <span className="absolute left-1 top-1 flex items-center gap-1">
            {tag && <span className="h-2.5 w-2.5 rounded-full ring-1 ring-black/40" style={{ backgroundColor: tag.color }} />}
            <span className="rounded bg-black/60 px-1 text-[9px] font-bold text-white">{audio ? '♪ AUDIO' : m.role === 'foreground' ? 'FG' : 'BG'}</span>
          </span>
          {isHeavy(m) && !m.originalPath && m.perf && (
            <span
              title={`Video ${perfLabel(m.perf)} giải mã bằng CPU trên máy này — có thể giật trên máy yếu. Chuột phải → Tối ưu cho máy yếu`}
              className="absolute bottom-1 left-1 flex items-center gap-0.5 rounded bg-amber-500 px-1 text-[9px] font-bold text-black"
            >
              <Lightning size={10} weight="fill" /> Nặng
            </span>
          )}
          <span className="absolute right-1 top-1 flex items-center gap-1 text-white">
            {isLogo && !audio && <Star size={12} weight="fill" className="text-yellow-400" aria-label="Logo" />}
            {m.type === 'video' && <VideoCamera size={12} />}
          </span>
        </div>
        {!renaming && (
          <span className="flex h-6 items-center gap-1.5 bg-surface px-2 text-2xs text-fg-2">
            {audio ? <MusicNotes size={12} /> : m.type === 'video' ? <VideoCamera size={12} /> : <ImageSquare size={12} />}
            <span className="truncate">{m.name}</span>
            {live && <span className="ml-auto font-bold text-live">{audio ? 'PHÁT' : 'LIVE'}</span>}
          </span>
        )}
      </button>
      {renaming && (
        <div className="bg-surface p-0.5">
          <InlineInput
            initial={m.name}
            label="Tên media"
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

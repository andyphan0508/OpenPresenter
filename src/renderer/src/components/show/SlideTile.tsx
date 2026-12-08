import { Check, ChatText, Eraser, Image, MonitorPlay, MusicNotes, Timer, VideoCamera } from '@phosphor-icons/react'
import type { MouseEvent, ReactNode } from 'react'
import { sectionColor } from '../../constants/sections'
import { cueTitle } from '../../helpers/cues'
import { useStore } from '../../store'
import type { Slide, Theme } from '../../types'
import { SlideView } from '../slides/SlideView'
import { t } from '../../i18n'

interface SlideTileProps {
  slide: Slide
  themes: Theme[]
  index: number
  live?: boolean
  selected?: boolean
  checked?: boolean // part of a multi-selection
  onClick?: (e: MouseEvent) => void
  onDoubleClick?: () => void
  onContextMenu?: (e: MouseEvent) => void
  actions?: ReactNode // hover actions (top-right)
}

// ProPresenter-style tile: thumbnail on top, colored group label bar underneath.
export function SlideTile({ slide, themes, index, live, selected, checked, onClick, onDoubleClick, onContextMenu, actions }: SlideTileProps) {
  const media = useStore((st) => st.media)
  const timers = useStore((st) => st.timers)
  const messages = useStore((st) => st.messages)
  const color = slide.color ?? (slide.group ? sectionColor(slide.sectionType) : '#6b7280')
  const cues = slide.cues ?? []
  const names = {
    media: (id: string) => media.find((m) => m.id === id)?.name ?? '?',
    timer: (id: string) => timers.find((t) => t.id === id)?.name ?? '?',
    message: (id: string) => messages.find((m) => m.id === id)?.text.slice(0, 30) ?? '?'
  }
  const cueIcon = { clear: Eraser, media: MonitorPlay, audio: MusicNotes, timer: Timer, message: ChatText }
  const bgType = slide.background.type
  const chip = 'flex items-center gap-0.5 rounded bg-black/60 px-1 text-2xs font-semibold text-white'
  const ring = live ? 'ring-[3px] ring-live' : checked ? 'ring-[3px] ring-select' : selected ? 'ring-2 ring-select' : 'ring-1 ring-line-strong hover:ring-fg-2'
  return (
    <div className={`slide-tile group relative overflow-hidden rounded-md bg-surface ${live ? 'is-live' : ''} ${ring}`} onContextMenu={onContextMenu}>
      <button
        type="button"
        onClick={onClick}
        onDoubleClick={onDoubleClick}
        aria-label={`Slide ${index + 1}${slide.label ? `, ${slide.label}` : ''}${slide.hotKey ? `, ${t('phím {k}', { k: slide.hotKey.toUpperCase() })}` : ''}${live ? `, ${t('đang chiếu')}` : ''}${slide.disabled ? `, ${t('đã tắt')}` : ''}${cues.length ? `, ${t('{n} cue', { n: cues.length })}` : ''}`}
        aria-current={live ? 'true' : undefined}
        aria-pressed={checked}
        className={`block w-full text-left ${slide.disabled ? 'cursor-not-allowed' : 'cursor-pointer'}`}
      >
        <div className={slide.disabled ? 'opacity-40' : ''}>
          <SlideView slide={slide} themes={themes} />
        </div>
        <span className="flex h-6 items-center gap-1.5 px-2 text-2xs font-medium text-white" style={{ backgroundColor: color }}>
          <span className="font-mono opacity-80">{index + 1}</span>
          <span className="truncate">{slide.label ?? ''}</span>
          {live && <span className="ml-auto rounded bg-black/30 px-1 font-bold tracking-wide">LIVE</span>}
        </span>
      </button>
      <div className="pointer-events-none absolute left-1.5 top-1.5 flex flex-wrap items-center gap-1">
        {checked && (
          <span aria-hidden className="flex h-5 w-5 items-center justify-center rounded-full bg-select text-white shadow">
            <Check size={12} weight="bold" />
          </span>
        )}
        {slide.disabled && <span className={chip}>{t('Tắt')}</span>}
        {slide.hotKey && (
          <kbd title={t('Phím tắt {k}', { k: slide.hotKey.toUpperCase() })} className={`${chip} pointer-events-auto font-mono uppercase`}>
            {slide.hotKey}
          </kbd>
        )}
        {(bgType === 'image' || bgType === 'video') && (
          <span title={bgType === 'video' ? t('Nền video') : t('Nền ảnh')} className={`${chip} pointer-events-auto`}>
            {bgType === 'video' ? <VideoCamera size={11} /> : <Image size={11} />}
          </span>
        )}
        {cues.map((c, i) => {
          const Icon = cueIcon[c.type]
          return (
            <span key={i} title={cueTitle(c, names)} className={`${chip} pointer-events-auto`}>
              <Icon size={11} />
            </span>
          )
        })}
        {slide.duration > 0 && (
          <span title={t('Tự chuyển sau {n} giây', { n: slide.duration })} className={`${chip} pointer-events-auto`}>
            ⏱{slide.duration}s
          </span>
        )}
      </div>
      {actions && <div className="absolute right-1 top-1 hidden gap-0.5 rounded-md bg-black/60 p-0.5 group-hover:flex">{actions}</div>}
    </div>
  )
}

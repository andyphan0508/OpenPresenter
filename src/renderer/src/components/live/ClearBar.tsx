import { ChatText, Image, MusicNotes, SealCheck, Stack, TextT, XSquare } from '@phosphor-icons/react'
import type { ReactNode } from 'react'
import { useLiveSlide } from '../../hooks/useSelectors'
import { useStore } from '../../store'
import type { ClearTarget } from '../../types'
import { runLogo, runShowCommand } from '../../store/commands'

type Variant = 'panel' | 'toolbar'

interface ButtonProps {
  label: string
  keyHint?: string // none = no F-key
  title?: string
  icon: ReactNode
  lit: boolean
  onClick: () => void
  variant: Variant
  danger?: boolean
}

// Lit = that layer currently has something on screen. Panel: row under the preview (Pro7). Toolbar: Pro6 top-left.
function LayerButton({ label, keyHint, icon, lit, onClick, variant, danger, title }: ButtonProps) {
  const tone = danger
    ? 'border-danger bg-danger text-white hover:bg-danger/85'
    : lit
      ? 'border-live/60 bg-live/15 text-fg hover:bg-live/25'
      : 'border-line bg-surface text-muted hover:text-fg'
  const size = variant === 'toolbar' ? 'h-10 w-12 flex-shrink-0 whitespace-nowrap text-[10px]' : danger ? 'w-20 py-1.5' : 'flex-1 py-1.5'
  return (
    <button
      type="button"
      onClick={onClick}
      title={title ?? `${label} (${keyHint})`}
      aria-pressed={danger ? undefined : lit}
      className={`no-drag flex flex-col items-center justify-center gap-0.5 rounded-md border text-2xs font-medium cursor-pointer transition-colors duration-150 ${tone} ${size}`}
    >
      {icon}
      <span className="leading-none">{label}</span>
      {variant === 'panel' && keyHint && <span className="font-mono text-[9px] opacity-70">{keyHint}</span>}
    </button>
  )
}

export function ClearBar({ variant = 'panel' }: { variant?: Variant }) {
  const live = useLiveSlide()
  const layers = useStore((s) => s.layers)
  const hasMedia = useStore((s) => !!s.liveMediaId)
  const hasProps = useStore((s) => s.activePropIds.length > 0)
  const hasMessage = useStore((s) => !!s.activeMessageId)
  const logoOn = useStore((s) => s.logoOn)
  const audioOn = useStore((s) => !!s.liveAudioId)
  const slideOn = !!live && layers.text
  const mediaOn = layers.media && (hasMedia || !!live) && !logoOn
  const clear = (what: ClearTarget) => () => runShowCommand({ type: 'clear', what })
  const s = variant === 'toolbar' ? 16 : 15

  return (
    <div className={variant === 'toolbar' ? 'flex flex-shrink-0 gap-1' : 'flex gap-1.5 p-2'}>
      <LayerButton variant={variant} danger label="Xóa hết" keyHint="F1" icon={<XSquare size={variant === 'toolbar' ? 16 : 18} weight="bold" />} lit onClick={clear('all')} />
      <LayerButton variant={variant} label="Chữ" keyHint="F2" icon={<TextT size={s} />} lit={slideOn} onClick={clear('text')} />
      <LayerButton variant={variant} label="Nền" keyHint="F3" icon={<Image size={s} />} lit={mediaOn} onClick={clear('media')} />
      <LayerButton variant={variant} label="Props" keyHint="F4" icon={<Stack size={s} />} lit={hasProps} onClick={clear('props')} />
      <LayerButton variant={variant} label="Tin nhắn" keyHint="F5" icon={<ChatText size={s} />} lit={hasMessage} onClick={clear('messages')} />
      <LayerButton variant={variant} label="Âm thanh" title="Dừng âm thanh (mờ dần)" icon={<MusicNotes size={s} />} lit={audioOn} onClick={clear('audio')} />
      <LayerButton variant={variant} label="Logo" keyHint="F6" icon={<SealCheck size={s} />} lit={logoOn} onClick={runLogo} />
    </div>
  )
}

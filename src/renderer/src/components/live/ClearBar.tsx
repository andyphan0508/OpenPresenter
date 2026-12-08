import { ChatText, Image, MusicNotes, SealCheck, Stack, TextT, XSquare } from '@phosphor-icons/react'
import type { ReactNode } from 'react'
import { useLiveSlide } from '../../hooks/useSelectors'
import { runLogo, runShowCommand } from '../../store/commands'
import { useStore } from '../../store'
import type { ClearTarget } from '../../types'
import { t } from '../../i18n'

interface ButtonProps {
  label: string
  keyHint?: string // none = no F-key
  icon: ReactNode
  lit: boolean // that layer currently has something on screen
  onClick: () => void
  danger?: boolean
}

function LayerButton({ label, keyHint, icon, lit, onClick, danger }: ButtonProps) {
  const tone = danger
    ? 'border-danger bg-danger text-white hover:bg-danger/85'
    : lit
      ? 'border-live/60 bg-live/15 text-fg hover:bg-live/25'
      : 'border-line bg-surface text-muted hover:text-fg'
  const name = keyHint ? `${label} (${keyHint})` : label
  return (
    <button
      type="button"
      onClick={onClick}
      title={name}
      aria-label={name}
      aria-pressed={danger ? undefined : lit}
      className={`flex h-7 w-full items-center justify-center rounded-md border cursor-pointer transition-colors duration-150 ${tone}`}
    >
      {icon}
    </button>
  )
}

// Narrow vertical rail next to the preview: clear everything + one button per layer.
export function ClearBar() {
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

  return (
    <div role="group" aria-label={t('Xóa lớp')} className="flex w-9 flex-shrink-0 flex-col gap-1">
      <LayerButton danger label={t('Xóa hết')} keyHint="F1" icon={<XSquare size={16} weight="bold" />} lit onClick={clear('all')} />
      <LayerButton label={t('Xóa chữ')} keyHint="F2" icon={<TextT size={15} />} lit={slideOn} onClick={clear('text')} />
      <LayerButton label={t('Xóa nền')} keyHint="F3" icon={<Image size={15} />} lit={mediaOn} onClick={clear('media')} />
      <LayerButton label={t('Xóa props')} keyHint="F4" icon={<Stack size={15} />} lit={hasProps} onClick={clear('props')} />
      <LayerButton label={t('Xóa tin nhắn')} keyHint="F5" icon={<ChatText size={15} />} lit={hasMessage} onClick={clear('messages')} />
      <LayerButton label={t('Dừng âm thanh (mờ dần)')} icon={<MusicNotes size={15} />} lit={audioOn} onClick={clear('audio')} />
      <LayerButton label="Logo" keyHint="F6" icon={<SealCheck size={15} />} lit={logoOn} onClick={runLogo} />
    </div>
  )
}

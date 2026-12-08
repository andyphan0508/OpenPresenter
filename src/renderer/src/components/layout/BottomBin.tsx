import { X } from '@phosphor-icons/react'
import { useUiFeatures } from '../../hooks/useUiFeatures'
import { t, tk } from '../../i18n'
import { useStore } from '../../store'
import { BibleBin } from '../bible/BibleBin'
import { MediaBin } from '../media/MediaBin'
import { OcrBin } from '../ocr/OcrBin'
import { ThemeBin } from '../themes/ThemeBin'
import { IconButton } from '../ui/IconButton'

const TITLES = { bible: tk('Kinh Thánh'), media: 'Media', themes: 'Themes', ocr: tk('Đọc chữ từ ảnh (OCR)') } as const

// Collapsible bottom drawer under the slide grid (Bible / Media / Themes / OCR bins).
export function BottomBin() {
  const bin = useStore((s) => s.bottomBin)
  const toggle = useStore((s) => s.toggleBottomBin)
  const { hasBin } = useUiFeatures()
  if (!bin || !hasBin(bin)) return null
  return (
    <section className="flex h-full flex-col border-t border-line bg-panel">
      <header className="panel-head justify-between">
        <h2 className="panel-title">{t(TITLES[bin])}</h2>
        <IconButton size="sm" label={t('Đóng ngăn')} icon={<X size={14} />} onClick={() => toggle(bin)} />
      </header>
      <div className="min-h-0 flex-1">
        {bin === 'bible' && <BibleBin />}
        {bin === 'media' && <MediaBin />}
        {bin === 'themes' && <ThemeBin />}
        {bin === 'ocr' && <OcrBin />}
      </div>
    </section>
  )
}

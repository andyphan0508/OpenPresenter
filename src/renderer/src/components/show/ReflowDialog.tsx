import { useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { sectionColor } from '../../constants/sections'
import { parseReflow, reflowSlides, slidesToReflow } from '../../helpers/reflow'
import type { ServiceItem } from '../../helpers/serviceItems'
import { createBlankSlide, createThemedSlide, type GroupItem } from '../../helpers/slideFactory'
import { sectionTypeOf } from '../../helpers/songMarkdown'
import { useStore } from '../../store'
import { commitStep } from '../../store/history'
import type { Slide } from '../../types'
import { Button } from '../ui/Button'
import { Kbd } from '../ui/Kbd'
import { Modal } from '../ui/Modal'
import { t } from '../../i18n'

// Edit a whole service item as one text: blank line = new slide, [ĐK] = label, --- = translation.
export function ReflowDialog({ presId, item, onClose }: { presId: string; item: ServiceItem; onClose: () => void }) {
  const [text, setText] = useState(() => slidesToReflow(item.slides))
  const blocks = useMemo(() => parseReflow(text), [text])
  const themeId = item.slides[0]?.themeId

  const make = (g: GroupItem): Slide => {
    const typed = { ...g, sectionType: g.label ? sectionTypeOf(g.label) : undefined }
    if (item.group && themeId) return createThemedSlide(typed, item.group, themeId)
    const s = createBlankSlide()
    s.textBlocks[0].content = g.content
    return { ...s, group: item.group, label: g.label, sectionType: typed.sectionType, translation: g.translation }
  }

  const save = () => {
    const { replaceItemSlides, showToast } = useStore.getState()
    commitStep()
    replaceItemSlides(presId, item.key, reflowSlides(item.slides, text, make))
    commitStep()
    showToast(t('Đã cập nhật “{title}” — {n} slide', { title: item.group?.title ?? 'slide', n: blocks.length }), true)
    onClose()
  }

  // Portal: the sticky item header (backdrop-blur) would otherwise trap this fixed-position modal.
  return createPortal(
    <Modal
      title={t('Sửa dạng văn bản — {title}', { title: item.group?.title ?? 'Slide' })}
      onClose={onClose}
      width="w-[820px]"
      footer={
        <>
          <span className="mr-auto self-center text-xs text-muted">
            {blocks.length} slide · <Kbd>⌘</Kbd>
            <Kbd>Enter</Kbd> {t('để lưu')}
          </span>
          <Button onClick={onClose}>{t('Hủy')}</Button>
          <Button variant="primary" disabled={!blocks.length} onClick={save}>
            {t('Lưu')}
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-[1fr_220px] gap-4">
        <div className="space-y-1.5">
          <textarea
            autoFocus
            aria-label={t('Nội dung các slide')}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && blocks.length) {
                e.preventDefault()
                save()
              }
            }}
            spellCheck={false}
            className="input h-[52vh] resize-none py-2 font-sans text-[13px] leading-relaxed"
          />
          <p className="text-2xs text-muted">
            {t('Dòng trống = sang slide mới · [ĐK] ở dòng đầu = nhãn slide · dòng --- = phần dịch bên dưới. Slide không đổi giữ nguyên ghi chú, nền và vị trí đang chiếu.')}
          </p>
        </div>
        <ol className="h-[52vh] space-y-1 overflow-y-auto rounded-md border border-line p-1.5" aria-label={t('Xem trước các slide')}>
          {blocks.map((b, i) => (
            <li key={i} className="overflow-hidden rounded bg-surface">
              <span
                className="flex h-5 items-center gap-1.5 px-1.5 text-2xs font-medium text-white"
                style={{ backgroundColor: b.label ? sectionColor(sectionTypeOf(b.label)) : '#6b7280' }}
              >
                <span className="font-mono opacity-80">{i + 1}</span>
                <span className="truncate">{b.label ?? ''}</span>
              </span>
              <p className="line-clamp-3 whitespace-pre-line px-1.5 py-1 text-2xs text-fg-2">{b.content}</p>
            </li>
          ))}
        </ol>
      </div>
    </Modal>,
    document.body
  )
}

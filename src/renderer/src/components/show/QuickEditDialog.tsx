import { useState } from 'react'
import { createPortal } from 'react-dom'
import { withLabel } from '../../helpers/bulkEdit'
import { useStore } from '../../store'
import { commitStep } from '../../store/history'
import type { Slide } from '../../types'
import { Button } from '../ui/Button'
import { Kbd } from '../ui/Kbd'
import { Modal } from '../ui/Modal'
import { t } from '../../i18n'

// "Sửa nhanh": text, translation and label of one slide without leaving Show mode.
export function QuickEditDialog({ presId, slide, focus, onClose }: { presId: string; slide: Slide; focus?: 'label'; onClose: () => void }) {
  const live = useStore((s) => s.liveSlideId === slide.id)
  const [text, setText] = useState(slide.textBlocks[0]?.content ?? '')
  const [translation, setTranslation] = useState(slide.translation ?? '')
  const [label, setLabel] = useState(slide.label ?? '')

  const save = () => {
    const s = useStore.getState()
    commitStep()
    s.updateSlides(presId, [slide.id], (x) => ({
      ...withLabel(label)(x),
      translation: translation || undefined,
      textBlocks: x.textBlocks.map((b, i) => (i === 0 ? { ...b, content: text } : b))
    }))
    s.showToast(t('Đã lưu slide'), true)
    onClose()
  }
  const onKeyDown = (e: React.KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault()
      save()
    }
  }

  return createPortal(
    <Modal
      title={t('Sửa nhanh slide')}
      onClose={onClose}
      width="w-[520px]"
      footer={
        <>
          <span className="mr-auto self-center text-xs text-muted">
            <Kbd>⌘</Kbd>
            <Kbd>Enter</Kbd> {t('để lưu')}
          </span>
          <Button onClick={onClose}>{t('Hủy')}</Button>
          <Button variant="primary" onClick={save}>
            {t('Lưu')}
          </Button>
        </>
      }
    >
      <div className="space-y-3" onKeyDown={onKeyDown}>
        {live && <p className="rounded bg-live/15 px-2 py-1 text-xs text-fg">{t('Đang chiếu — thay đổi hiện ngay khi lưu')}</p>}
        <label className="block space-y-1 text-xs text-muted">
          {t('Nhãn')}
          <input autoFocus={focus === 'label'} value={label} onChange={(e) => setLabel(e.target.value)} placeholder={t('Câu 1, ĐK…')} className="input h-8 text-[13px] text-fg" />
        </label>
        <label className="block space-y-1 text-xs text-muted">
          {t('Nội dung')}
          <textarea autoFocus={focus !== 'label'} value={text} onChange={(e) => setText(e.target.value)} rows={6} className="input resize-none py-2 text-[13px] leading-relaxed text-fg" />
        </label>
        <label className="block space-y-1 text-xs text-muted">
          {t('Phần dịch')}
          <textarea value={translation} onChange={(e) => setTranslation(e.target.value)} rows={3} className="input resize-none py-2 text-[13px] leading-relaxed text-fg" />
        </label>
      </div>
    </Modal>,
    document.body
  )
}

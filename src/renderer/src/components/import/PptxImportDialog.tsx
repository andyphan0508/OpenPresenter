import { FilePpt, Image as ImageIcon, Note } from '@phosphor-icons/react'
import { usePptxImport } from '../../hooks/usePptxImport'
import { textToItems } from '../../helpers/pptxSlides'
import { useStore } from '../../store'
import { Button } from '../ui/Button'
import { Field } from '../ui/Field'
import { Modal } from '../ui/Modal'
import { t } from '../../i18n'

// PowerPoint (.pptx) text import: preview as editable text, then add to the service or save as a song.
export function PptxImportDialog({ onClose }: { onClose: () => void }) {
  const hasService = useStore((s) => !!s.currentPresentationId)
  const { preview, text, setText, useBackground, setUseBackground, error, busy, pick, addToService, saveAsSong } = usePptxImport()
  const count = textToItems(text).length

  return (
    <Modal
      title={t('Nhập PowerPoint')}
      onClose={onClose}
      width="w-[640px]"
      footer={
        <>
          <Button variant="secondary" disabled={!count} onClick={() => saveAsSong() && onClose()}>
            {t('Lưu thành bài hát')}
          </Button>
          <Button variant="primary" disabled={!count || !hasService} onClick={() => addToService() && onClose()}>
            {t('Thêm vào buổi nhóm')}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <Button variant="primary" icon={<FilePpt size={15} />} disabled={busy} onClick={pick}>
            {busy ? t('Đang đọc…') : preview ? t('Chọn file khác…') : t('Chọn file .pptx…')}
          </Button>
          <span className="truncate text-[13px] text-fg-2">{preview?.name ?? t('Chưa chọn file. Chỉ hỗ trợ .pptx (không phải .ppt).')}</span>
        </div>

        {error && (
          <p role="alert" className="rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-[13px] text-danger">
            {error}
          </p>
        )}

        {preview && (
          <>
            <Field label={t('Nội dung ({n} slide)', { n: count })} hint={t('Mỗi slide cách nhau một dòng trống. Dòng “ĐK”, “1.”, “Câu 1” đầu slide sẽ thành nhãn đoạn.')}>
              {(id) => <textarea id={id} value={text} onChange={(e) => setText(e.target.value)} rows={12} className="input font-mono text-[13px]" />}
            </Field>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-fg-2">
              <span className="inline-flex items-center gap-1.5">
                <Note size={14} /> {t('{n} slide có ghi chú (không nhập)', { n: preview.notes.length })}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ImageIcon size={14} /> {t('{n} ảnh', { n: preview.images.length })}
              </span>
              {preview.images.length > 0 && (
                <label className="inline-flex cursor-pointer items-center gap-1.5">
                  <input type="checkbox" checked={useBackground} onChange={(e) => setUseBackground(e.target.checked)} />
                  {t('Dùng ảnh đầu tiên làm nền')}
                </label>
              )}
            </div>
            {!hasService && <p className="text-2xs text-muted">{t('Hãy chọn hoặc tạo một buổi nhóm để thêm vào.')}</p>}
          </>
        )}
      </div>
    </Modal>
  )
}

import { useClipboardImport } from '../../hooks/useClipboardImport'
import type { SplitMode } from '../../helpers/clipboardImport'
import { t } from '../../i18n'
import { ThemeSelect } from '../themes/ThemeSelect'
import { Button } from '../ui/Button'
import { Field } from '../ui/Field'
import { Modal } from '../ui/Modal'
import { Tabs } from '../ui/Tabs'
import { ClipboardPreview } from './ClipboardPreview'

const check = 'inline-flex cursor-pointer items-center gap-1.5 text-[13px] text-fg-2'

// "Nhập văn bản từ clipboard": plain pasted lyrics → slides (by lines / paragraphs / delimiter) → library song and/or service.
export function ClipboardImportDialog({ onClose }: { onClose: () => void }) {
  const c = useClipboardImport(onClose)
  const { split } = c
  const modes: { id: SplitMode; label: string }[] = [
    { id: 'lines', label: t('Dòng') },
    { id: 'paragraphs', label: t('Đoạn') },
    { id: 'delimiter', label: t('Ký tự phân cách') }
  ]

  return (
    <Modal
      title={t('Nhập văn bản từ clipboard')}
      onClose={onClose}
      width="w-[900px]"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>{t('Huỷ')}</Button>
          <Button variant="primary" disabled={!c.canImport} onClick={c.run}>{t('Nhập')}</Button>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-5">
        <div className="space-y-3">
          <Field label={t('Văn bản')}>
            {(id) => (
              <textarea
                id={id}
                value={c.text}
                onChange={(e) => c.setText(e.target.value)}
                rows={10}
                placeholder={c.clipboardFailed ? t('Không đọc được clipboard — hãy dán văn bản vào đây.') : t('Dán lời bài hát vào đây…')}
                className="input font-mono text-[13px]"
              />
            )}
          </Field>
          <Field label={t('Tiêu đề')}>
            {(id) => <input id={id} value={c.title} onChange={(e) => c.setTitle(e.target.value)} className="input" />}
          </Field>
        </div>

        <div className="space-y-3">
          <div>
            <span className="label">{t('Chia slide theo')}</span>
            <Tabs variant="segmented" tabs={modes} value={split.mode} onChange={(mode) => c.setSplit({ mode })} />
            <div className="mt-2 flex items-center gap-2 text-[13px] text-fg-2">
              {split.mode === 'delimiter' ? (
                <>
                  <label htmlFor="clip-delim">{t('Ký tự phân cách')}</label>
                  <input id="clip-delim" value={split.delimiter} onChange={(e) => c.setSplit({ delimiter: e.target.value })} className="input w-24 font-mono" />
                </>
              ) : (
                <>
                  <input
                    aria-label={split.mode === 'lines' ? t('Số dòng mỗi slide') : t('Số đoạn mỗi slide')}
                    type="number" min={1} max={20} value={split.count}
                    onChange={(e) => c.setSplit({ count: Math.max(1, Math.floor(+e.target.value) || 1) })}
                    className="input w-16"
                  />
                  <span>{split.mode === 'lines' ? t('dòng mỗi slide') : t('đoạn mỗi slide')}</span>
                </>
              )}
            </div>
            <p className="mt-1 text-2xs text-muted">
              {split.mode === 'lines' && t('Dòng trống luôn bắt đầu slide mới.')}
              {split.mode === 'paragraphs' && t('Đoạn là các dòng liền nhau, cách nhau bằng dòng trống.')}
              {split.mode === 'delimiter' && t('Slide mới bắt đầu tại mỗi ký tự phân cách (trên dòng riêng hoặc giữa dòng); ký tự này bị bỏ.')}
            </p>
          </div>

          <label className={check}>
            <input type="checkbox" checked={split.detectLabels} onChange={(e) => c.setSplit({ detectLabels: e.target.checked })} />
            {t('Nhận diện tên đoạn')}
          </label>

          <Field label={t('Theme')} hint={t('Bài hát trong thư viện không gắn theme; theme chỉ áp dụng cho slide khi thêm vào chương trình.')}>
            {(id) => <ThemeSelect id={id} value={c.themeId} onChange={c.setThemeId} />}
          </Field>

          <div className="space-y-1.5">
            <span className="label">{t('Nhập vào')}</span>
            <label className={check}>
              <input type="checkbox" checked={c.toLibrary} onChange={(e) => c.setToLibrary(e.target.checked)} />
              {t('Bài hát mới trong thư viện')}
            </label>
            <br />
            <label className={`${check} ${c.hasService ? '' : 'opacity-50'}`}>
              <input type="checkbox" disabled={!c.hasService} checked={c.toService} onChange={(e) => c.setToService(e.target.checked)} />
              {t('Thêm vào chương trình đang mở')}
            </label>
            {!c.hasService && <p className="text-2xs text-muted">{t('Hãy mở hoặc tạo một buổi nhóm để thêm vào.')}</p>}
          </div>
        </div>

        <div className="col-span-2">
          <span className="label">{t('{n} slide', { n: c.slides.length })}</span>
          <ClipboardPreview slides={c.slides} />
        </div>
      </div>
    </Modal>
  )
}

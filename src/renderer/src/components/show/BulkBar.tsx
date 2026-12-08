import { t, tk } from '../../i18n'
import { Trash, X } from '@phosphor-icons/react'
import { useState } from 'react'
import { mediaUrl } from '../../api/media'
import { withBackground, withLabel, withTheme, withTransition } from '../../helpers/bulkEdit'
import { useStore } from '../../store'
import { deleteSlidesSafely } from '../../store/commands'
import { commitStep } from '../../store/history'
import type { Slide, SlideTransition } from '../../types'
import { Button } from '../ui/Button'
import { IconButton } from '../ui/IconButton'
import { NO_THEME, ThemeSelect } from '../themes/ThemeSelect'
import { HotKeySelect } from './HotKeySelect'

const TRANSITIONS: { id: SlideTransition; label: string }[] = [
  { id: 'none', label: tk('Cắt') },
  { id: 'fade', label: tk('Mờ dần') },
  { id: 'slide', label: tk('Đẩy') },
  { id: 'zoom', label: tk('Phóng') }
]
const LABELS = ['Câu 1', 'Câu 2', 'Câu 3', 'Câu 4', 'ĐK', 'Cầu nối', 'Kết', 'Intro']

// Shown above the slide grid while several slides are selected (⌘/⇧-click). Every action is one undo step.
export function BulkBar({ presId }: { presId: string }) {
  const ids = useStore((s) => s.selectedSlideIds)
  const themes = useStore((s) => s.themes)
  const media = useStore((s) => s.media)
  const single = useStore((s) => (s.selectedSlideIds.length === 1 ? s.presentations.find((p) => p.id === presId)?.slides.find((x) => x.id === s.selectedSlideIds[0]) : undefined))
  const { updateSlides, clearSlideSelection, showToast } = useStore.getState()
  const [label, setLabel] = useState('')
  if (!ids.length) return null

  const n = ids.length
  const visual = media.filter((m) => m.type !== 'audio') // audio is never a background
  const apply = (fn: (slide: Slide) => Slide, what: string) => {
    commitStep()
    updateSlides(presId, ids, fn)
    showToast(`${what} (${t('{n} slide(s)', { n })})`, true)
  }
  const remove = () => deleteSlidesSafely(presId, ids)

  return (
    <div
      role="toolbar"
      aria-label={t('Thao tác với các slide đã chọn')}
      className="sticky bottom-3 z-20 mx-auto mt-3 flex w-fit max-w-full flex-wrap items-center gap-2 rounded-lg border border-select/50 bg-panel px-3 py-2 shadow-2xl"
    >
      <span className="mr-1 rounded bg-select px-2 py-0.5 text-xs font-semibold text-white">{t('{n} slide đã chọn', { n })}</span>

      <ThemeSelect
        aria-label={t('Áp theme')}
        value=""
        placeholder={t('Theme…')}
        allowNone={t('Không theme (giữ kiểu hiện tại)')}
        onChange={(v) => apply(withTheme(v === NO_THEME ? null : v, themes), t('Đã áp theme'))}
        className="input h-7 w-auto py-0 text-xs"
      />

      <select
        aria-label={t('Áp chuyển cảnh')}
        value=""
        onChange={(e) => apply(withTransition(e.target.value as SlideTransition), t('Đã đổi chuyển cảnh'))}
        className="input h-7 w-auto py-0 text-xs"
      >
        <option value="" disabled>{t('Chuyển cảnh…')}</option>
        {TRANSITIONS.map((tr) => (
          <option key={tr.id} value={tr.id}>{t(tr.label)}</option>
        ))}
      </select>

      <select
        aria-label={t('Áp nền')}
        value=""
        onChange={(e) => {
          const v = e.target.value
          const item = visual.find((m) => m.id === v)
          const bg = item
            ? item.type === 'video'
              ? { type: 'video' as const, url: mediaUrl(item.path), loop: true, muted: true }
              : { type: 'image' as const, url: mediaUrl(item.path), fit: 'cover' as const }
            : { type: 'color' as const, value: v }
          apply(withBackground(bg, themes), t('Đã đổi nền'))
        }}
        className="input h-7 w-auto py-0 text-xs"
      >
        <option value="" disabled>{t('Nền…')}</option>
        <option value="#000000">{t('Màu đen')}</option>
        <option value="#ffffff">{t('Màu trắng')}</option>
        {visual.length > 0 && (
          <optgroup label="Media">
            {visual.map((m) => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </optgroup>
        )}
      </select>

      <form
        className="flex items-center gap-1"
        onSubmit={(e) => {
          e.preventDefault()
          apply(withLabel(label), label.trim() ? t('Đã đặt nhãn "{l}"', { l: label.trim() }) : t('Đã bỏ nhãn'))
          setLabel('')
        }}
      >
        <input
          aria-label={t('Nhãn cho các slide đã chọn')}
          list="bulk-labels"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder={t('Nhãn (ĐK, Câu 1…)')}
          className="input h-7 w-36 py-0 text-xs"
        />
        <datalist id="bulk-labels">
          {LABELS.map((l) => (
            <option key={l} value={l} />
          ))}
        </datalist>
        <Button size="sm" type="submit">{t('Đặt nhãn')}</Button>
      </form>

      {single && <HotKeySelect presId={presId} slide={single} className="h-7 w-auto py-0 text-xs" />}

      <div className="flex items-center gap-1">
        <Button size="sm" variant="danger" icon={<Trash size={13} />} onClick={remove}>
          {t('Xóa')}
        </Button>
        <IconButton size="sm" label={t('Bỏ chọn (Esc)')} icon={<X size={14} />} onClick={clearSlideSelection} />
      </div>
    </div>
  )
}

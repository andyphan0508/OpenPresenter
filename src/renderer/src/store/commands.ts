import { t } from '../i18n'
import type { ClearTarget, MidiActionType, RemoteAction } from '../types'
import { commitStep } from './history'
import { useStore } from './index'

// One entry point for show commands coming from keyboard, phone remote or MIDI.
export function runShowCommand(action: RemoteAction): void {
  const s = useStore.getState()
  switch (action.type) {
    case 'next': return s.goNext()
    case 'prev': return s.goPrev()
    case 'goto': return s.goLive(action.slideId)
    case 'clear': return s.clear(action.what)
  }
}

export function runMidiAction(action: MidiActionType): void {
  if (action === 'next' || action === 'prev') return runShowCommand({ type: action })
  runShowCommand({ type: 'clear', what: action.slice('clear:'.length) as ClearTarget })
}

// Logo (F6 / Logo button). Not a ClearTarget on purpose: remote + MIDI validation stay unchanged.
export function runLogo(): void {
  const s = useStore.getState()
  if (!s.showLogo()) s.showToast(t('Chưa chọn logo — vào Cài đặt › Màn hình & Theme › Logo (F6)'))
}

// The one way the UI deletes slides (bulk bar, Delete key, context menu): never the slide on screen —
// that would blank the output mid-service. One undo step, with a toast.
export function deleteSlidesSafely(presId: string, ids: string[]): void {
  const s = useStore.getState()
  const keep = ids.filter((id) => id !== s.liveSlideId)
  const skippedLive = keep.length < ids.length
  if (keep.length) {
    commitStep()
    s.deleteSlides(presId, keep)
  }
  s.showToast(
    skippedLive
      ? keep.length
        ? t('Đã xóa {n} slide — giữ lại slide đang chiếu (F1 trước nếu muốn xóa)', { n: keep.length })
        : t('Đang chiếu slide này — bấm F1 (Xóa hết) trước khi xóa')
      : t('Đã xóa {n} slide', { n: keep.length }),
    keep.length > 0
  )
}

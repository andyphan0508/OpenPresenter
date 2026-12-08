import { create } from 'zustand'
import { cancelOptimize, onOptimizeProgress, optimizeVideoFile } from '../api/media'
import { canOptimize } from '../helpers/videoPerf'
import { useStore } from '../store'
import { commitStep } from '../store/history'
import { t } from '../i18n'

// Conversion queue (one at a time — it re-encodes in real time). Lives outside React so a conversion keeps
// going when the media bin is closed.
interface OptimizerState {
  queue: string[] // media ids waiting
  current: { id: string; name: string; fraction: number } | null
}
export const useOptimizer = create<OptimizerState>(() => ({ queue: [], current: null }))

let running = false
let cancelled = false

async function run() {
  if (running) return
  running = true
  const off = onOptimizeProgress((fraction) => useOptimizer.setState((s) => (s.current ? { current: { ...s.current, fraction } } : s)))
  try {
    for (;;) {
      const id = useOptimizer.getState().queue[0]
      if (!id) break
      useOptimizer.setState((s) => ({ queue: s.queue.slice(1) }))
      const item = useStore.getState().media.find((m) => m.id === id)
      if (!item || !canOptimize(item)) continue
      useOptimizer.setState({ current: { id, name: item.name, fraction: 0 } })
      const res = await optimizeVideoFile(item.path)
      useOptimizer.setState({ current: null })
      const s = useStore.getState()
      if (res.ok) {
        // The item may have been removed or re-pointed during the conversion.
        if (s.media.find((m) => m.id === id)?.path !== item.path) continue
        commitStep()
        s.replaceMediaFile(id, res.path, item.path)
        s.showToast(t('Đã tối ưu “{name}” (H.264 1080p)', { name: item.name }), true)
      } else if (!cancelled) s.showToast(t('Không tối ưu được “{name}”: {err}', { name: item.name, err: res.error ?? '' }))
    }
  } finally {
    off()
    running = false
    cancelled = false
  }
}

export function optimizeMedia(ids: string[]): void {
  const state = useOptimizer.getState()
  const fresh = ids.filter((id) => id !== state.current?.id && !state.queue.includes(id))
  if (!fresh.length) return
  useOptimizer.setState((s) => ({ queue: [...s.queue, ...fresh] }))
  void run()
}

export function cancelOptimization(): void {
  cancelled = true
  useOptimizer.setState({ queue: [] })
  void cancelOptimize()
}

export const isOptimizing = (id: string) => {
  const s = useOptimizer.getState()
  return s.current?.id === id || s.queue.includes(id)
}

// Back to the original file (undoable); slides follow like when optimizing.
export function restoreOriginal(id: string): void {
  const s = useStore.getState()
  const item = s.media.find((m) => m.id === id)
  if (!item?.originalPath) return
  commitStep()
  s.replaceMediaFile(id, item.originalPath)
  s.showToast(t('Đã khôi phục bản gốc của “{name}”', { name: item.name }), true)
}

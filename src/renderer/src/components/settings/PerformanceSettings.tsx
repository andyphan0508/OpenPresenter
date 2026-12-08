import { useEffect, useState } from 'react'
import { gpuStatus, setIgnoreGpuBlocklist } from '../../api/media'
import { canOptimize } from '../../helpers/videoPerf'
import { optimizeMedia, useOptimizer } from '../../hooks/videoOptimizer'
import { t } from '../../i18n'
import { useStore } from '../../store'
import { Button } from '../ui/Button'

type Status = Awaited<ReturnType<typeof gpuStatus>>
// Electron reports 'enabled', 'enabled_on', 'enabled_force'… for working features.
const on = (v?: string) => !!v && v.startsWith('enabled')

export function PerformanceSettings() {
  const [gpu, setGpu] = useState<Status | null>(null)
  const media = useStore((s) => s.media)
  const busy = useOptimizer((s) => !!s.current || s.queue.length > 0)
  useEffect(() => void gpuStatus().then(setGpu), [])

  const todo = media.filter((m) => canOptimize(m))
  const heavy = todo.filter((m) => m.perf?.hw === false).length
  const row = (label: string, ok: boolean | null) => (
    <div className="flex items-center justify-between rounded bg-surface px-3 py-1.5 text-xs">
      <span className="text-fg-2">{label}</span>
      <span className={ok === null ? 'text-muted' : ok ? 'text-fg' : 'font-semibold text-amber-400'}>{ok === null ? '…' : ok ? t('Bật') : t('Tắt (phần mềm)')}</span>
    </div>
  )

  return (
    <div className="space-y-5">
      <section className="space-y-2">
        <h3 className="label">{t('Card đồ họa (GPU)')}</h3>
        {row(t('Tăng tốc GPU (compositing)'), gpu ? on(gpu.features.gpu_compositing) : null)}
        {row(t('Giải mã video bằng phần cứng'), gpu ? on(gpu.features.video_decode) : null)}
        {gpu && !on(gpu.features.gpu_compositing) && (
          <p className="text-2xs text-amber-400">{t('GPU đang bị tắt nên mọi thứ chạy bằng CPU. Cập nhật driver card đồ họa, hoặc thử bật tùy chọn bỏ qua danh sách chặn bên dưới.')}</p>
        )}
        <label className="flex cursor-pointer items-start gap-2 pt-1 text-xs text-fg-2">
          <input
            type="checkbox"
            checked={gpu?.ignoreBlocklist ?? false}
            disabled={!gpu}
            onChange={(e) => {
              void setIgnoreGpuBlocklist(e.target.checked).then(() => gpuStatus().then(setGpu))
            }}
            className="mt-0.5 h-4 w-4 accent-select"
          />
          <span>
            {t('Bỏ qua danh sách chặn GPU (máy cũ)')}
            <span className="block text-2xs text-muted">{t('Chỉ bật khi GPU đang bị tắt. Cần khởi động lại ứng dụng; nếu hình ảnh lỗi, tắt đi.')}</span>
          </span>
        </label>
      </section>

      <section className="space-y-2">
        <h3 className="label">{t('Video nặng')}</h3>
        <p className="text-2xs text-muted">
          {t('Video AV1 hoặc 4K có thể giải mã bằng CPU và làm giật trên máy yếu. Tối ưu sẽ tạo bản H.264 1080p (bản gốc giữ nguyên, có thể khôi phục bằng chuột phải ở thư viện Media).')}
        </p>
        <div className="flex items-center gap-3">
          <Button variant="primary" size="sm" disabled={!todo.length || busy} onClick={() => optimizeMedia(todo.map((m) => m.id))}>
            {t('Tối ưu tất cả ({n})', { n: todo.length })}
          </Button>
          <span className="text-2xs text-muted">{t('{cpu} video giải mã bằng CPU, {big} video lớn hơn 1080p', { cpu: heavy, big: todo.length - heavy })}</span>
        </div>
      </section>
    </div>
  )
}

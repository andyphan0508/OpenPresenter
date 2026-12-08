import { checkUpdates } from '../../api/updates'
import { useUpdates } from '../../hooks/useUpdates'
import { useStore } from '../../store'
import { Button } from '../ui/Button'

export function UpdateSettings() {
  const u = useUpdates()
  const auto = useStore((s) => s.settings.autoCheckUpdates)
  const updateSettings = useStore((s) => s.updateSettings)
  const busy = u.status === 'checking' || u.status === 'downloading'

  return (
    <section className="space-y-3">
      <h3 className="label">Cập nhật</h3>
      <p className="text-xs text-fg-2">Phiên bản hiện tại: {u.currentVersion}</p>
      <div className="flex items-center gap-3">
        <Button variant="primary" size="sm" disabled={busy} onClick={() => void checkUpdates()}>
          Kiểm tra ngay
        </Button>
        <span className="text-2xs text-muted">
          {u.status === 'checking' && 'Đang kiểm tra…'}
          {u.status === 'none' && 'Bạn đang dùng bản mới nhất'}
          {(u.status === 'available' || u.status === 'downloading' || u.status === 'downloaded') && `Có bản mới ${u.version}: bấm chuông "Thông báo" để tải`}
          {u.status === 'error' && <span className="text-amber-400">Không kiểm tra được: {u.error}</span>}
        </span>
      </div>
      <label className="flex cursor-pointer items-start gap-2 text-xs text-fg-2">
        <input type="checkbox" checked={auto} onChange={(e) => updateSettings({ autoCheckUpdates: e.target.checked })} className="mt-0.5 h-4 w-4 accent-select" />
        <span>
          Tự động kiểm tra
          <span className="block text-2xs text-muted">Kiểm tra bản mới trên GitHub khi mở ứng dụng và mỗi 6 giờ. Chỉ thông báo, không tự cài.</span>
        </span>
      </label>
    </section>
  )
}

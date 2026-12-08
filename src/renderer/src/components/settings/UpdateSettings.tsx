import { checkUpdates } from '../../api/updates'
import { useUpdates } from '../../hooks/useUpdates'
import { t } from '../../i18n'
import { useStore } from '../../store'
import { Button } from '../ui/Button'

export function UpdateSettings() {
  const u = useUpdates()
  const auto = useStore((s) => s.settings.autoCheckUpdates)
  const updateSettings = useStore((s) => s.updateSettings)
  const busy = u.status === 'checking' || u.status === 'downloading'

  return (
    <section className="space-y-3">
      <h3 className="label">{t('Cập nhật')}</h3>
      <p className="text-xs text-fg-2">{t('Phiên bản hiện tại: {version}', { version: u.currentVersion })}</p>
      <div className="flex items-center gap-3">
        <Button variant="primary" size="sm" disabled={busy} onClick={() => void checkUpdates()}>
          {t('Kiểm tra ngay')}
        </Button>
        <span className="text-2xs text-muted">
          {u.status === 'checking' && t('Đang kiểm tra…')}
          {u.status === 'none' && t('Bạn đang dùng bản mới nhất')}
          {(u.status === 'available' || u.status === 'downloading' || u.status === 'downloaded') && t('Có bản mới {version}: bấm chuông "Thông báo" để tải', { version: u.version })}
          {u.status === 'error' && <span className="text-amber-400">{t('Không kiểm tra được: {error}', { error: u.error ?? '' })}</span>}
        </span>
      </div>
      <label className="flex cursor-pointer items-start gap-2 text-xs text-fg-2">
        <input type="checkbox" checked={auto} onChange={(e) => updateSettings({ autoCheckUpdates: e.target.checked })} className="mt-0.5 h-4 w-4 accent-select" />
        <span>
          {t('Tự động kiểm tra')}
          <span className="block text-2xs text-muted">{t('Kiểm tra bản mới trên GitHub khi mở ứng dụng và mỗi 6 giờ. Chỉ thông báo, không tự cài.')}</span>
        </span>
      </label>
    </section>
  )
}

import { checkUpdates, cancelUpdateDownload, downloadUpdate, openInstaller, openReleasePage, quitApp, skipUpdate } from '../../api/updates'
import { useUpdates } from '../../hooks/useUpdates'
import { getLanguage, t } from '../../i18n'
import { Button } from '../ui/Button'

export const formatMB = (bytes: number) => `${(bytes / 1048576).toFixed(bytes < 10485760 ? 1 : 0)} MB`

// Release summary + the update flow: download → progress → open installer / quit to install.
export function NotificationsPopover() {
  const u = useUpdates()
  const date = u.publishedAt ? new Date(u.publishedAt).toLocaleDateString(getLanguage() === 'en' ? 'en-US' : 'vi-VN') : ''
  const hasUpdate = u.status === 'available' || (u.status === 'error' && !!u.version) || u.status === 'downloading' || u.status === 'downloaded'

  return (
    <div role="dialog" aria-label={t('Thông báo')} className="w-80 rounded-lg border border-line-strong bg-panel p-4 text-[13px] text-fg shadow-xl">
      {hasUpdate ? (
        <div className="space-y-3">
          <div>
            <p className="font-semibold">{t('Có bản mới {version}', { version: u.version })}</p>
            <p className="text-2xs text-muted">
              {t('Bạn đang dùng {version}', { version: u.currentVersion })}
              {date && t(' · phát hành {date}', { date })}
            </p>
          </div>
          {u.notes && <p className="max-h-40 overflow-y-auto whitespace-pre-wrap rounded bg-surface p-2 text-2xs text-fg-2">{u.notes}</p>}

          {(u.status === 'available' || u.status === 'error') && (
            <div className="space-y-2">
              {u.assetName ? (
                <Button variant="primary" className="w-full" onClick={() => void downloadUpdate()}>
                  {t('Tải bản mới')}{u.size ? ` (${formatMB(u.size)})` : ''}
                </Button>
              ) : (
                <Button variant="primary" className="w-full" onClick={() => void openReleasePage()}>
                  {t('Mở trang tải về')}
                </Button>
              )}
              <button type="button" onClick={() => void skipUpdate()} className="text-2xs text-muted cursor-pointer hover:text-fg">
                {t('Bỏ qua bản này')}
              </button>
            </div>
          )}

          {u.status === 'downloading' && (
            <div className="space-y-2">
              <div role="progressbar" aria-valuenow={Math.round(u.progress * 100)} aria-valuemin={0} aria-valuemax={100} className="h-2 overflow-hidden rounded-full bg-surface">
                <div className="h-full bg-select transition-[width] duration-200" style={{ width: `${Math.round(u.progress * 100)}%` }} />
              </div>
              <div className="flex items-center justify-between text-2xs text-muted">
                <span>{t('Đang tải… {pct}%', { pct: Math.round(u.progress * 100) })}</span>
                <button type="button" onClick={() => void cancelUpdateDownload()} className="cursor-pointer hover:text-fg">
                  {t('Hủy')}
                </button>
              </div>
            </div>
          )}

          {u.status === 'downloaded' && (
            <div className="space-y-2">
              <p className="text-2xs text-muted">{t('Đã tải xong {name} vào thư mục Tải xuống. Mở bộ cài, cài đặt xong thì mở lại ứng dụng.', { name: u.assetName ?? '' })}</p>
              <div className="flex gap-2">
                <Button variant="secondary" className="flex-1" onClick={() => void openInstaller()}>
                  {t('Mở bộ cài')}
                </Button>
                <Button variant="primary" className="flex-1" onClick={() => void quitApp()}>
                  {t('Thoát để cài đặt')}
                </Button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <p>{u.status === 'checking' ? t('Đang kiểm tra…') : t('Bạn đang dùng bản mới nhất (v{version})', { version: u.currentVersion })}</p>
      )}

      {u.status === 'error' && <p className="mt-2 text-2xs text-amber-400">{t('Không kiểm tra được: {err}', { err: u.error ?? '' })}</p>}

      {u.status !== 'downloading' && u.status !== 'downloaded' && (
        <button
          type="button"
          disabled={u.status === 'checking'}
          onClick={() => void checkUpdates()}
          className="mt-3 text-2xs text-muted cursor-pointer hover:text-fg disabled:cursor-default disabled:opacity-40"
        >
          {t('Kiểm tra lại')}
        </button>
      )}
    </div>
  )
}

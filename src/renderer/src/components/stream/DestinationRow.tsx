import { CheckCircle } from '@phosphor-icons/react'
import { useState } from 'react'
import type { StreamDestId, StreamDestStatus } from '../../api/stream'
import { DEST_LABEL, formatBytes, STATE_VIEW } from '../../helpers/streamFormat'
import { Button } from '../ui/Button'
import { Switch } from './Switch'
import { t } from '../../i18n'

interface Props {
  id: StreamDestId
  enabled: boolean
  keySaved: boolean
  canStoreKeys: boolean
  locked: boolean // streaming: settings frozen
  customUrl: string
  status?: StreamDestStatus
  onToggle: (on: boolean) => void
  onUrl: (url: string) => void
  onSaveKey: (key: string | null) => Promise<void>
}

// One destination: on/off, stream key (write-only: the key never comes back to the UI), live status.
export function DestinationRow({ id, enabled, keySaved, canStoreKeys, locked, customUrl, status, onToggle, onUrl, onSaveKey }: Props) {
  const [draft, setDraft] = useState('')
  const [saving, setSaving] = useState(false)
  const [replacing, setReplacing] = useState(false)
  const name = t(DEST_LABEL[id])
  const view = STATE_VIEW[status?.state ?? 'idle']
  const showInput = !keySaved || replacing

  const save = async () => {
    if (!draft.trim()) return
    setSaving(true)
    await onSaveKey(draft.trim()).finally(() => setSaving(false))
    setDraft('')
    setReplacing(false)
  }

  return (
    <div className={`rounded-lg border px-3.5 py-3 ${enabled ? 'border-line-strong bg-surface' : 'border-line bg-panel'}`}>
      <div className="flex items-center gap-3">
        <Switch checked={enabled} onChange={onToggle} label={t('Phát lên {name}', { name })} disabled={locked} />
        <span className="flex-1 text-[13px] font-semibold text-fg">{name}</span>
        {status && (
          <span className="flex items-center gap-2 text-xs text-fg-2" role="status">
            <span className={`h-2 w-2 rounded-full ${view.dot}`} aria-hidden />
            {t(view.text)}
          </span>
        )}
      </div>

      {enabled && (
        <div className="mt-3 space-y-2.5">
          {id === 'custom' && (
            <div>
              <label className="label" htmlFor="stream-custom-url">
                {t('Địa chỉ máy chủ')}
              </label>
              <input
                id="stream-custom-url"
                className="input font-mono"
                placeholder={t('rtmp://máy-chủ/live')}
                value={customUrl}
                disabled={locked}
                onChange={(e) => onUrl(e.target.value)}
              />
            </div>
          )}
          <div>
            <label className="label" htmlFor={`stream-key-${id}`}>
              {t('Khoá luồng')}
            </label>
            {showInput ? (
              <div className="flex gap-2">
                <input
                  id={`stream-key-${id}`}
                  type="password"
                  autoComplete="off"
                  spellCheck={false}
                  className="input font-mono"
                  placeholder={id === 'custom' ? t('Để trống nếu đã nằm trong địa chỉ') : t('Dán khoá luồng từ trang quản lý phát trực tiếp')}
                  value={draft}
                  disabled={locked || !canStoreKeys}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && save()}
                />
                <Button variant="primary" onClick={save} disabled={!draft.trim() || saving || locked || !canStoreKeys}>
                  {t('Lưu khoá')}
                </Button>
                {replacing && (
                  <Button variant="ghost" onClick={() => (setReplacing(false), setDraft(''))}>
                    {t('Huỷ')}
                  </Button>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <span className="flex flex-1 items-center gap-2 rounded-md border border-line bg-app px-2.5 py-1.5 text-[13px] text-fg-2">
                  <CheckCircle size={15} weight="fill" className="text-ok" />
                  {t('Đã lưu (mã hoá trên máy này)')}
                </span>
                <Button onClick={() => setReplacing(true)} disabled={locked}>
                  {t('Thay')}
                </Button>
                <Button variant="danger" onClick={() => onSaveKey(null)} disabled={locked}>
                  {t('Xoá')}
                </Button>
              </div>
            )}
            {!canStoreKeys && <p className="mt-1 text-2xs text-danger">{t('Máy này không hỗ trợ mã hoá nên không thể lưu khoá luồng.')}</p>}
          </div>
          {status && (status.message || status.state === 'live') && (
            <p className="text-2xs text-muted">
              {status.state === 'live'
                ? t('{kbps} kbps · {dropped} khung bị bỏ · {size} đã gửi', { kbps: status.kbps, dropped: status.dropped, size: formatBytes(status.bytes) })
                : status.message}
            </p>
          )}
        </div>
      )}
    </div>
  )
}

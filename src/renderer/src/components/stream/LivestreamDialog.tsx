import { CircleNotch, FolderOpen, Record, Stop, WarningCircle } from '@phosphor-icons/react'
import { useState } from 'react'
import { pickRecordFolder, revealRecording, setStreamKey, startStream, stopStream, type StreamDestId } from '../../api/stream'
import { useStream, useStreamPrefs } from '../../hooks/useStream'
import { DEST_LABEL, formatBytes, formatElapsed, PRESETS } from '../../helpers/streamFormat'
import { Button } from '../ui/Button'
import { Modal } from '../ui/Modal'
import { AudioInputField } from './AudioInputField'
import { DestinationRow } from './DestinationRow'
import { Switch } from './Switch'

const DESTS: StreamDestId[] = ['youtube', 'facebook', 'custom']

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="mb-5 last:mb-0">
    <h3 className="panel-title mb-2">{title}</h3>
    {children}
  </section>
)

export function LivestreamDialog({ onClose }: { onClose: () => void }) {
  const { status, info, setInfo, elapsedSec } = useStream()
  const [prefs, setPrefs] = useStreamPrefs()
  const [confirmStop, setConfirmStop] = useState(false)
  const [busy, setBusy] = useState(false)

  const onAir = status.running || status.starting
  const locked = onAir || busy
  const unavailable = info && !info.available
  const keyOk = (id: StreamDestId) => id === 'custom' || !!info?.keys[id]
  const readyDests = DESTS.filter((id) => prefs.enabled[id] && keyOk(id) && (id !== 'custom' || /^rtmps?:\/\//.test(prefs.customUrl.trim())))
  const missing = DESTS.filter((id) => prefs.enabled[id] && !readyDests.includes(id))
  const canStart = !unavailable && !onAir && !busy && (readyDests.length > 0 || prefs.record)
  const recDir = prefs.recordDir ?? info?.defaultRecordDir ?? ''

  const start = async () => {
    setBusy(true)
    await startStream({
      dests: readyDests.map((id) => ({ id, url: id === 'custom' ? prefs.customUrl.trim() : undefined })),
      preset: prefs.preset,
      audioDevice: prefs.audioDevice,
      record: prefs.record ? { dir: recDir } : null
    }).finally(() => setBusy(false))
  }
  const stop = async () => {
    setBusy(true)
    setConfirmStop(false)
    await stopStream().finally(() => setBusy(false))
  }
  const saveKey = async (id: StreamDestId, key: string | null) => setInfo(await setStreamKey(id, key))
  const chooseFolder = async () => {
    const dir = await pickRecordFolder()
    if (dir) setPrefs({ recordDir: dir })
  }

  const footer = confirmStop ? (
    <>
      <span className="mr-auto self-center text-[13px] text-fg">Dừng phát trực tiếp? Người xem sẽ mất hình.</span>
      <Button onClick={() => setConfirmStop(false)}>Tiếp tục phát</Button>
      <Button variant="danger" icon={<Stop size={14} weight="fill" />} onClick={stop}>
        Dừng phát
      </Button>
    </>
  ) : (
    <>
      {missing.length > 0 && !onAir && (
        <span className="mr-auto self-center text-xs text-live">
          Thiếu {prefs.enabled.custom && missing.includes('custom') ? 'địa chỉ / ' : ''}khoá luồng: {missing.map((m) => DEST_LABEL[m]).join(', ')}
        </span>
      )}
      <Button onClick={onClose}>Đóng</Button>
      {onAir ? (
        <Button variant="danger" className="!h-10 px-6 !text-sm" icon={<Stop size={16} weight="fill" />} disabled={busy || status.starting} onClick={() => setConfirmStop(true)}>
          Dừng phát
        </Button>
      ) : (
        <Button variant="live" className="!h-10 px-6 !text-sm" icon={busy ? <CircleNotch size={16} className="animate-spin" /> : <Record size={16} weight="fill" />} disabled={!canStart} onClick={start}>
          {busy ? 'Đang khởi động…' : 'Bắt đầu phát'}
        </Button>
      )}
    </>
  )

  return (
    <Modal title="Phát trực tiếp & ghi hình" onClose={onClose} width="w-[660px]" footer={footer}>
      {unavailable && (
        <div role="alert" className="mb-4 flex gap-3 rounded-md border border-live/40 bg-live/10 px-3 py-2.5 text-[13px] text-fg">
          <WarningCircle size={18} weight="fill" className="mt-0.5 flex-shrink-0 text-live" />
          <div>
            <p className="font-medium">{info.reason}</p>
            <p className="mt-0.5 text-xs text-fg-2">Bộ phát trực tiếp hiện có cho macOS chip Apple (M1 trở lên).</p>
          </div>
        </div>
      )}
      {status.error && !onAir && (
        <div role="alert" className="mb-4 flex gap-3 rounded-md border border-danger/40 bg-danger/10 px-3 py-2.5 text-[13px] text-fg">
          <WarningCircle size={18} weight="fill" className="mt-0.5 flex-shrink-0 text-danger" />
          <p>{status.error}</p>
        </div>
      )}

      {status.running && (
        <div className="mb-5 flex items-center gap-5 rounded-lg border border-danger/40 bg-danger/10 px-4 py-3" role="status">
          <span className="flex items-center gap-2 text-[13px] font-semibold text-danger">
            <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-danger" aria-hidden />
            ĐANG PHÁT
          </span>
          <span className="font-mono text-xl text-fg">{formatElapsed(elapsedSec)}</span>
          {status.recording && !status.recording.error && (
            <button
              type="button"
              className="ml-auto text-xs text-fg-2 underline-offset-2 hover:text-fg hover:underline cursor-pointer"
              onClick={() => revealRecording(status.recording!.path)}
              title="Mở thư mục chứa file ghi hình"
            >
              Ghi hình: {formatBytes(status.recording.bytes)}
            </button>
          )}
        </div>
      )}
      {status.warning && onAir && <p className="mb-4 text-xs text-live">{status.warning}</p>}
      {status.recording?.error && <p className="mb-4 text-xs text-danger">Ghi hình lỗi: {status.recording.error}</p>}

      <Section title="Nơi phát">
        <div className="space-y-2">
          {DESTS.map((id) => (
            <DestinationRow
              key={id}
              id={id}
              enabled={prefs.enabled[id]}
              keySaved={!!info?.keys[id]}
              canStoreKeys={info?.canStoreKeys ?? true}
              locked={locked || !!unavailable}
              customUrl={prefs.customUrl}
              status={status.dests[id]}
              onToggle={(on) => setPrefs({ enabled: { ...prefs.enabled, [id]: on } })}
              onUrl={(customUrl) => setPrefs({ customUrl })}
              onSaveKey={(k) => saveKey(id, k)}
            />
          ))}
        </div>
      </Section>

      <Section title="Chất lượng">
        <div role="radiogroup" aria-label="Chất lượng hình" className="grid grid-cols-3 gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              role="radio"
              aria-checked={prefs.preset === p.id}
              disabled={locked}
              onClick={() => setPrefs({ preset: p.id })}
              className={`rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${
                prefs.preset === p.id ? 'border-select bg-select/10' : 'border-line-strong bg-surface hover:bg-raised'
              }`}
            >
              <span className="block text-[13px] font-semibold text-fg">{p.label}</span>
              <span className="block text-2xs text-muted">{p.hint}</span>
            </button>
          ))}
        </div>
      </Section>

      <Section title="Âm thanh">
        <AudioInputField value={prefs.audioDevice} onChange={(audioDevice) => setPrefs({ audioDevice })} locked={locked} active={!unavailable} />
      </Section>

      <Section title="Ghi hình">
        <div className="flex items-center gap-3">
          <Switch checked={prefs.record} onChange={(record) => setPrefs({ record })} label="Ghi hình thành file MP4" disabled={locked || !!unavailable} />
          <span className="text-[13px] text-fg">Ghi hình thành file MP4 trên máy</span>
        </div>
        {prefs.record && (
          <div className="mt-2.5 flex items-center gap-2">
            <span className="input flex-1 truncate font-mono text-xs" title={recDir}>
              {recDir}
            </span>
            <Button icon={<FolderOpen size={14} />} onClick={chooseFolder} disabled={locked}>
              Chọn thư mục…
            </Button>
          </div>
        )}
      </Section>
    </Modal>
  )
}

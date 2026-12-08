import { ArrowSquareOut, ArrowsClockwise, Broadcast, CheckCircle, CircleNotch, Stop, WarningCircle } from '@phosphor-icons/react'
import { useEffect, type ReactNode } from 'react'
import { openDecklinkHelp, type DecklinkInfo, type DecklinkStatus } from '../../api/decklink'
import type { DecklinkControl } from '../../hooks/useDecklink'
import { t, tk } from '../../i18n'
import { useStore } from '../../store'
import type { KeyMode } from '../../types'
import { Button } from '../ui/Button'
import { Field } from '../ui/Field'

type Device = DecklinkInfo['devices'][number]

interface Mode {
  id: KeyMode
  label: string
  hint: string
  needs?: 'externalKeying' | 'internalKeying'
}

const MODE_GROUPS: { title: string; modes: Mode[] }[] = [
  {
    title: tk('Key trên ATEM / mixer — 1 dây SDI'),
    modes: [
      { id: 'luma', label: tk('Luma Key — chữ trên nền đen'), hint: tk('ATEM: Upstream hoặc Downstream Key → Luma, chỉnh Clip/Gain. Chữ màu tối sẽ bị mất.') },
      { id: 'chroma', label: tk('Chroma Key — nền xanh lá'), hint: tk('ATEM: Upstream Key → Chroma, chọn màu xanh. Tránh chữ/viền màu xanh lá.') }
    ]
  },
  {
    title: tk('Key bằng thiết bị Blackmagic'),
    modes: [
      {
        id: 'external',
        label: tk('Fill + Key — Downstream Key (DSK)'),
        hint: tk('SDI ra 1 = Fill, SDI ra 2 = Key. ATEM: DSK → Fill / Key Source là 2 ngõ vào đó, bật "Pre Multiplied Key".'),
        needs: 'externalKeying'
      },
      {
        id: 'internal',
        label: tk('Keyer trong UltraStudio'),
        hint: tk('Thiết bị tự chồng lời lên tín hiệu SDI vào (camera/mixer) rồi xuất ra SDI — không cần key trên mixer.'),
        needs: 'internalKeying'
      }
    ]
  },
  {
    title: tk('Không key'),
    modes: [{ id: 'full', label: tk('Toàn màn hình'), hint: tk('Giống màn hình khán phòng, có cả hình nền/video.') }]
  }
]
const MODES = MODE_GROUPS.flatMap((g) => g.modes)

const supports = (device: Device | undefined, mode: Mode | undefined) => !mode?.needs || !device || device[mode.needs]

type Tone = 'idle' | 'ok' | 'warn' | 'error' | 'live'
interface Banner {
  tone: Tone
  title: string
  body?: ReactNode
  actions?: { label: string; onClick: () => void }[]
}

const TONES: Record<Tone, { box: string; icon: ReactNode }> = {
  idle: { box: 'border-line bg-surface text-fg', icon: <CircleNotch size={18} className="animate-spin text-muted" /> },
  ok: { box: 'border-ok/40 bg-ok/10 text-fg', icon: <CheckCircle size={18} weight="fill" className="text-ok" /> },
  warn: { box: 'border-live/40 bg-live/10 text-fg', icon: <WarningCircle size={18} weight="fill" className="text-live" /> },
  error: { box: 'border-danger/40 bg-danger/10 text-fg', icon: <WarningCircle size={18} weight="fill" className="text-danger" /> },
  live: { box: 'border-live bg-live/15 text-fg', icon: <Broadcast size={18} weight="fill" className="animate-pulse text-live" /> }
}

const download = { label: tk('Tải Desktop Video'), onClick: () => openDecklinkHelp('download') }
const setup = { label: tk('Mở Desktop Video Setup'), onClick: () => openDecklinkHelp('setup') }
const driverExt = { label: tk('Mở Phần mở rộng trình điều khiển'), onClick: () => openDecklinkHelp('driver-extensions') }
const cameraExt = { label: tk('Mở Phần mở rộng camera'), onClick: () => openDecklinkHelp('camera-extensions') }
const reactivate = { label: tk('Gửi lại yêu cầu cài driver'), onClick: () => openDecklinkHelp('reactivate') }

const Rescan = () => <span className="mt-1.5 block text-2xs text-muted">{t('OpenPresenter tự tìm lại thiết bị mỗi 5 giây.')}</span>
const EnableDriver = () => (
  <>
    {t('ⓘ cạnh')} <b>{t('Phần mở rộng trình điều khiển')}</b> {t('→ bật')} <b>BlackmagicIO.DExt</b>.
  </>
)
const SettingsPath = () => <b>{t('Cài đặt hệ thống → Cài đặt chung → Mục đăng nhập & Phần mở rộng')}</b>

// No device yet: the driver extension state tells the operator which approval is missing.
function noDevice(state: DecklinkInfo['driverExtension']): Banner {
  const steps = (title: string, items: ReactNode[], actions: Banner['actions']): Banner => ({
    tone: 'warn',
    title,
    body: (
      <>
        <ol className="mt-1 list-decimal space-y-0.5 pl-4">
          {items.map((it, i) => <li key={i}>{it}</li>)}
        </ol>
        <Rescan />
      </>
    ),
    actions
  })
  if (state === 'camera-blocking') {
    return steps(
      t('Cần cho phép 2 phần mở rộng của Blackmagic'),
      [
        <>
          <SettingsPath /> → {t('ⓘ cạnh')} <b>{t('Phần mở rộng camera')}</b> {t('→ bật Blackmagic (bắt buộc để trình cài của Blackmagic chuyển sang driver thiết bị; có thể tắt lại sau).')}
        </>,
        <>{t('Vài giây sau,')} <EnableDriver /></>,
        t('Rút cắm lại dây Thunderbolt của UltraStudio.')
      ],
      [cameraExt, driverExt]
    )
  }
  if (state === 'waiting' || state === 'disabled') {
    return steps(
      state === 'waiting' ? t('Driver UltraStudio đang chờ bạn cho phép') : t('Driver UltraStudio đang bị tắt'),
      [<><SettingsPath /> → <EnableDriver /></>, t('Rút cắm lại dây Thunderbolt của UltraStudio.')],
      [driverExt]
    )
  }
  if (state === 'missing') {
    return steps(
      t('macOS chưa nhận yêu cầu cài driver UltraStudio'),
      [
        <>{t('Bấm')} <b>{t('Gửi lại yêu cầu cài driver')}</b>{t('; khi macOS hỏi, chọn')} <b>{t('Mở Cài đặt hệ thống')}</b>.</>,
        <>{t('Trong')} <b>{t('Phần mở rộng trình điều khiển')}</b>{t(', bật Blackmagic.')}</>,
        t('Nếu vẫn không thấy: đăng xuất rồi đăng nhập lại, hoặc khởi động lại máy.')
      ],
      [reactivate, driverExt]
    )
  }
  return {
    tone: 'warn',
    title: t('Chưa thấy thiết bị Blackmagic'),
    body: (
      <>
        {t('Rút cắm lại dây Thunderbolt; mở Desktop Video Setup kiểm tra thiết bị và cập nhật firmware nếu được hỏi; đóng Media Express / OBS / DaVinci Resolve nếu đang dùng thiết bị.')}
        <Rescan />
      </>
    ),
    actions: [setup]
  }
}

// One answer to "where am I and what do I do next", from driver → device → ready → on air.
function banner(info: DecklinkInfo | null, status: DecklinkStatus, device: Device | undefined, mode: Mode | undefined, format: string): Banner {
  if (!info) return { tone: 'idle', title: t('Đang kiểm tra thiết bị Blackmagic…') }
  if (!info.available) {
    return {
      tone: 'error',
      title: t('Chưa cài module Blackmagic cho OpenPresenter'),
      body: (
        <>
          {t('Trong thư mục OpenPresenter chạy')} <code className="rounded bg-surface px-1">npm run setup:blackmagic</code> {t('rồi mở lại ứng dụng.')}
          {info.error && <span className="mt-1 block break-all text-2xs text-muted">{info.error}</span>}
        </>
      ),
      actions: [download]
    }
  }
  if (status.running) {
    return {
      tone: 'live',
      title: t('Đang xuất ra {name}', { name: device?.name ?? t('thiết bị') }),
      body: `${mode ? t(mode.label) : ''} · ${format}. ${t('Đổi cài đặt bên dưới sẽ tự khởi động lại tín hiệu.')}`
    }
  }
  if (info.error) return { tone: 'error', title: t('Driver Blackmagic chưa sẵn sàng'), body: info.error, actions: [download] }
  if (!info.devices.length) return noDevice(info.driverExtension)
  if (status.error) return { tone: 'error', title: t('Không bắt đầu xuất được'), body: status.error }
  if (!supports(device, mode)) {
    return { tone: 'warn', title: t('{device} không hỗ trợ "{mode}"', { device: device!.name, mode: t(mode!.label) }), body: t('Chọn chế độ khác ở bước 2.') }
  }
  return { tone: 'ok', title: t('{device} sẵn sàng', { device: device!.name }), body: t('Kiểm tra chuẩn video và cách key rồi bấm "Bắt đầu xuất".') }
}

function StatusBanner({ tone, title, body, actions }: Banner) {
  return (
    <div role="status" className={`flex gap-3 rounded-md border px-3 py-2.5 ${TONES[tone].box}`}>
      <span className="mt-0.5 flex-shrink-0">{TONES[tone].icon}</span>
      <div className="min-w-0 flex-1 text-[13px]">
        <p className="font-medium">{title}</p>
        {body && <div className="mt-0.5 text-xs text-fg-2">{body}</div>}
        {actions && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {actions.map((a) => (
              <Button key={a.label} size="sm" icon={<ArrowSquareOut size={13} />} onClick={a.onClick}>
                {t(a.label)}
              </Button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

const Step = ({ n, children }: { n: number; children: ReactNode }) => (
  <h3 className="mb-2 flex items-center gap-2 text-[13px] font-semibold text-fg">
    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-select text-2xs text-white">{n}</span>
    {children}
  </h3>
)

const is50Hz = (label: string) => /25|50/.test(label)

// Blackmagic UltraStudio / DeckLink output (Thunderbolt) for keying lyrics into the livestream.
export function BlackmagicSettings({ control }: { control: DecklinkControl }) {
  const settings = useStore((s) => s.settings)
  const updateSettings = useStore((s) => s.updateSettings)
  const { info, status, refresh, start, stop } = control

  const devices = info?.devices ?? []
  const device = devices.find((d) => d.index === settings.decklinkDevice) ?? devices[0]
  const mode = MODES.find((m) => m.id === settings.decklinkKeyMode)
  const formatLabel = info?.formats.find((f) => f.id === settings.decklinkFormat)?.label ?? settings.decklinkFormat
  const recommended: KeyMode = device?.externalKeying ? 'external' : 'luma'
  const blocked = !device ? t('Cần có thiết bị trước khi xuất.') : !supports(device, mode) ? t('Thiết bị không hỗ trợ chế độ đã chọn.') : ''

  // Fresh list whenever the tab opens; keep scanning while nothing is plugged in (hot-plug, driver just approved).
  useEffect(() => void refresh(), [refresh])
  const scanning = !!info?.available && !devices.length && !status.running
  useEffect(() => {
    if (!scanning) return
    const timer = setInterval(refresh, 5000)
    return () => clearInterval(timer)
  }, [scanning, refresh])

  return (
    <div className="space-y-5">
      <StatusBanner {...banner(info, status, device, mode, formatLabel)} />

      <section>
        <Step n={1}>{t('Thiết bị & chuẩn video')}</Step>
        <div className="grid grid-cols-2 gap-5">
          <Field label={t('Thiết bị')}>
            {(id) => (
              <div className="flex gap-2">
                <select
                  id={id}
                  value={device?.index ?? ''}
                  disabled={!devices.length}
                  onChange={(e) => updateSettings({ decklinkDevice: +e.target.value })}
                  className="input"
                >
                  {!devices.length && <option value="">{scanning ? t('Đang tìm thiết bị…') : t('Không có thiết bị')}</option>}
                  {devices.map((d) => (
                    <option key={d.index} value={d.index}>{d.name}</option>
                  ))}
                </select>
                <Button icon={<ArrowsClockwise size={14} className={scanning ? 'animate-spin' : ''} />} onClick={refresh}>
                  {t('Tìm lại')}
                </Button>
              </div>
            )}
          </Field>
          <Field label={t('Chuẩn video')} hint={t('Phải trùng chuẩn đang đặt trên ATEM / mixer. Ở Việt Nam thường dùng 50 Hz.')}>
            {(id) => (
              <select id={id} value={settings.decklinkFormat} onChange={(e) => updateSettings({ decklinkFormat: e.target.value })} className="input">
                {[true, false].map((hz50) => (
                  <optgroup key={String(hz50)} label={hz50 ? '50 Hz (PAL)' : '60 Hz (NTSC)'}>
                    {info?.formats.filter((f) => is50Hz(f.label) === hz50).map((f) => (
                      <option key={f.id} value={f.id}>{f.label}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
            )}
          </Field>
        </div>
      </section>

      <section>
        <Step n={2}>{t('Cách đưa lời vào livestream')}</Step>
        <div className="space-y-3">
          {MODE_GROUPS.map((g) => (
            <fieldset key={g.title}>
              <legend className="label">{t(g.title)}</legend>
              <div className="space-y-1.5">
                {g.modes.map((m) => {
                  const unsupported = !supports(device, m)
                  const checked = settings.decklinkKeyMode === m.id
                  return (
                    <label
                      key={m.id}
                      className={`flex gap-3 rounded-md border px-3 py-2 transition-colors ${
                        checked ? 'border-select bg-select/10' : 'border-line hover:bg-raised'
                      } ${unsupported ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
                    >
                      <input
                        type="radio"
                        name="decklink-key"
                        checked={checked}
                        disabled={unsupported}
                        onChange={() => updateSettings({ decklinkKeyMode: m.id })}
                        className="mt-0.5 h-4 w-4 accent-select"
                      />
                      <span>
                        <span className="flex items-center gap-2 text-[13px] font-medium text-fg">
                          {t(m.label)}
                          {device && m.id === recommended && (
                            <span className="rounded bg-ok/15 px-1.5 py-px text-2xs font-semibold text-ok">{t('Khuyên dùng')}</span>
                          )}
                          {unsupported && <span className="font-normal text-muted">{t('— thiết bị này không hỗ trợ')}</span>}
                        </span>
                        <span className="block text-2xs text-muted">{t(m.hint)}</span>
                      </span>
                    </label>
                  )
                })}
              </div>
            </fieldset>
          ))}
        </div>
      </section>

      {/* Pinned to the bottom of the scrolling dialog body so Start / Stop is always reachable. */}
      <div className="sticky -bottom-5 -mx-5 -mb-5 flex items-center justify-between gap-4 border-t border-line bg-panel px-5 py-3">

        <p className="text-2xs text-muted">
          {blocked && !status.running ? (
            <span className="text-live">{blocked}</span>
          ) : (
            t('Ở các chế độ key chỉ có chữ, props và thông báo được xuất — hình nền/video bị bỏ.')
          )}
        </p>
        {status.running ? (
          <Button variant="danger" icon={<Stop size={14} />} onClick={stop}>
            {t('Dừng xuất')}
          </Button>
        ) : (
          <Button variant="live" icon={<Broadcast size={14} />} disabled={!!blocked} title={blocked || undefined} onClick={start}>
            {t('Bắt đầu xuất')}
          </Button>
        )}
      </div>
    </div>
  )
}

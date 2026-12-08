import { CaretDown, Check } from '@phosphor-icons/react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { listDeviceFonts, type DeviceFontFamily } from '../../api/fonts'
import { BASIC_FONTS, foldText, fontStack, isGenericFamily, primaryFamily, pushRecentFont } from '../../helpers/fonts'
import { useOwnerWindow } from '../../hooks/useOwnerDocument'
import { useStore } from '../../store'
import { t, tk } from '../../i18n'

interface Option {
  key: string
  family: string
  section: string
  missing?: boolean
}

const SAMPLE = 'Chúa ở cùng'
const ROW_H = 30
const PANEL_H = 340

// Searchable font list: recent, basic, then every family installed on this machine.
export function FontPicker({ id, value, onChange }: { id?: string; value: string; onChange: (stack: string) => void }) {
  const recent = useStore((s) => s.settings.recentFonts)
  const updateSettings = useStore((s) => s.updateSettings)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const [device, setDevice] = useState<DeviceFontFamily[] | null>(null)
  const [pos, setPos] = useState<{ left: number; width: number; top?: number; bottom?: number }>({ left: 0, width: 240 })
  const btnRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const listId = useId()
  const win = useOwnerWindow()

  const current = primaryFamily(value)

  useEffect(() => {
    if (open && !device) void listDeviceFonts().then(setDevice)
  }, [open, device])

  const options = useMemo(() => {
    const q = foldText(query.trim())
    const match = (f: string) => !q || foldText(f).includes(q)
    const out: Option[] = []
    const installed = new Set(device?.map((d) => d.family))
    const known = new Set([...BASIC_FONTS, ...(device?.map((d) => d.family) ?? [])])
    // Saved fonts that this machine lacks stay visible so the operator knows why text looks different.
    if (current && device && device.length > 0 && !known.has(current) && !isGenericFamily(current) && match(current)) {
      out.push({ key: 'missing', family: current, section: '', missing: true })
    }
    for (const f of recent) if (match(f) && (installed.has(f) || BASIC_FONTS.includes(f) || f === current)) out.push({ key: `r:${f}`, family: f, section: tk('Gần đây') })
    for (const f of BASIC_FONTS) if (match(f)) out.push({ key: `b:${f}`, family: f, section: tk('Cơ bản') })
    for (const d of device ?? []) if (match(d.family)) out.push({ key: `d:${d.family}`, family: d.family, section: tk('Font trên máy') })
    return out
  }, [query, device, recent, current])

  const close = () => {
    setOpen(false)
    setQuery('')
    btnRef.current?.focus()
  }

  const openPanel = () => {
    const r = btnRef.current!.getBoundingClientRect()
    const below = win.innerHeight - r.bottom
    setPos({ left: r.left, width: Math.max(r.width, 280), ...(below >= PANEL_H || below >= r.top ? { top: r.bottom + 4 } : { bottom: win.innerHeight - r.top + 4 }) })
    setActive(0)
    setOpen(true)
  }

  const choose = (o: Option) => {
    onChange(fontStack(o.family))
    updateSettings({ recentFonts: pushRecentFont(recent, o.family) })
    close()
  }

  useEffect(() => setActive(0), [query])

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (!panelRef.current?.contains(e.target as Node) && !btnRef.current?.contains(e.target as Node)) setOpen(false)
    }
    win.document.addEventListener('mousedown', onDown)
    return () => win.document.removeEventListener('mousedown', onDown)
  }, [open, win])

  useEffect(() => {
    panelRef.current?.querySelector(`[data-idx="${active}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [active, open])

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') setActive((a) => Math.min(a + 1, options.length - 1))
    else if (e.key === 'ArrowUp') setActive((a) => Math.max(a - 1, 0))
    else if (e.key === 'Enter') options[active] && choose(options[active])
    else if (e.key === 'Escape') close()
    else if (e.key === 'Tab') setOpen(false)
    else return
    if (e.key !== 'Tab') e.preventDefault()
    e.stopPropagation()
  }

  let lastSection = ''
  return (
    <>
      <button
        ref={btnRef}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => (open ? close() : openPanel())}
        className="input flex items-center justify-between gap-2 text-left"
      >
        <span className="truncate" style={{ fontFamily: value }}>
          {current || t('Chọn font')}
        </span>
        <CaretDown size={12} className="flex-shrink-0 text-muted" />
      </button>
      {open && (
        <div
          ref={panelRef}
          onKeyDown={onKeyDown}
          style={{ position: 'fixed', left: pos.left, width: pos.width, top: pos.top, bottom: pos.bottom, height: PANEL_H }}
          className="z-50 flex flex-col overflow-hidden rounded-lg border border-line-strong bg-raised shadow-xl"
        >
          <div className="border-b border-line p-2">
            <input
              autoFocus
              role="combobox"
              aria-label={t('Tìm font')}
              aria-expanded
              aria-controls={listId}
              aria-activedescendant={options[active] ? `${listId}-${active}` : undefined}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('Tìm font…')}
              className="input"
            />
          </div>
          <div id={listId} role="listbox" aria-label={t('Phông chữ')} className="min-h-0 flex-1 overflow-y-auto py-1">
            {options.map((o, i) => {
              const header = o.section !== lastSection ? o.section : ''
              lastSection = o.section
              const selected = o.family === current
              return (
                <div key={o.key}>
                  {header && <div className="px-3 pb-1 pt-2 text-2xs font-semibold uppercase tracking-wider text-muted">{t(header)}</div>}
                  <div
                    id={`${listId}-${i}`}
                    data-idx={i}
                    role="option"
                    aria-selected={selected}
                    onMouseMove={() => active !== i && setActive(i)}
                    onClick={() => choose(o)}
                    // content-visibility keeps ~500 rows cheap: off-screen rows skip layout and paint.
                    style={{ contentVisibility: 'auto', containIntrinsicSize: `auto ${ROW_H}px`, height: ROW_H }}
                    className={`flex cursor-pointer items-center gap-2 px-3 text-[14px] ${i === active ? 'bg-surface' : ''} ${selected ? 'text-select' : 'text-fg'}`}
                  >
                    <span className="w-3.5 flex-shrink-0">{selected && <Check size={12} weight="bold" />}</span>
                    <span className="min-w-0 flex-1 truncate" style={{ fontFamily: fontStack(o.family) }}>
                      {o.family}
                      {o.missing && <span className="ml-1.5 font-sans text-2xs text-muted">{t('(không có trên máy)')}</span>}
                    </span>
                    <span className="flex-shrink-0 text-[13px] text-fg-2" style={{ fontFamily: fontStack(o.family) }}>
                      {SAMPLE}
                    </span>
                  </div>
                </div>
              )
            })}
            {!device && <div className="px-3 py-2 text-xs text-muted">{t('Đang tải font trên máy…')}</div>}
            {device && options.length === 0 && <div className="px-3 py-3 text-xs text-muted">{t('Không tìm thấy font nào.')}</div>}
          </div>
        </div>
      )}
    </>
  )
}

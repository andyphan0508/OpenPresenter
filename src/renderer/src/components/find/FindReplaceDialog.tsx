import { ArrowRight, MagnifyingGlass } from '@phosphor-icons/react'
import { useMemo, useState } from 'react'
import { findAll, type FindHit, type FindOptions, type FindScope } from '../../helpers/findReplace'
import { useStore } from '../../store'
import { t, tk } from '../../i18n'
import { applyReplace } from '../../store/textEdits'
import { Button } from '../ui/Button'
import { Modal } from '../ui/Modal'
import { Tabs } from '../ui/Tabs'

const MAX_SHOWN = 300
const CONTEXT = 32

const SCOPE_HINT: Record<FindScope, string> = {
  service: tk('Chỉ các slide của buổi nhóm đang mở.'),
  services: tk('Slide của tất cả buổi nhóm.'),
  songs: tk('Lời bài hát trong thư viện. Bài đã thêm vào buổi nhóm là bản sao — không bị đổi theo.')
}

function Snippet({ hit, replacement }: { hit: FindHit; replacement: string }) {
  const before = hit.text.slice(Math.max(0, hit.start - CONTEXT), hit.start).replace(/\n/g, ' ⏎ ')
  const after = hit.text.slice(hit.end, hit.end + CONTEXT).replace(/\n/g, ' ⏎ ')
  return (
    <span className="min-w-0 truncate text-[13px] text-fg-2">
      {hit.start > CONTEXT && '…'}
      {before}
      <mark className="rounded bg-danger/20 px-0.5 text-fg line-through decoration-danger/60">{hit.text.slice(hit.start, hit.end)}</mark>
      {replacement && <mark className="ml-0.5 rounded bg-ok/20 px-0.5 text-fg">{replacement}</mark>}
      {after}
      {hit.end + CONTEXT < hit.text.length && '…'}
    </span>
  )
}

// ⌘F: find text in this service, every service or the song library; preview each match, replace the ticked ones.
export function FindReplaceDialog({ onClose }: { onClose: () => void }) {
  const presentations = useStore((s) => s.presentations)
  const songs = useStore((s) => s.songs)
  const currentPresentationId = useStore((s) => s.currentPresentationId)
  const [query, setQuery] = useState('')
  const [replacement, setReplacement] = useState('')
  const [scope, setScope] = useState<FindScope>(currentPresentationId ? 'service' : 'songs')
  const [opts, setOpts] = useState<FindOptions>({ ignoreAccents: false, matchCase: false, wholeWord: false })
  const [skipped, setSkipped] = useState<Set<string>>(new Set())

  const hits = useMemo(
    () => findAll(scope, query, opts, { presentations, songs, currentPresentationId }),
    [scope, query, opts, presentations, songs, currentPresentationId]
  )
  const chosen = hits.filter((h) => !skipped.has(h.key))
  const toggle = (key: string) =>
    setSkipped((s) => {
      const next = new Set(s)
      next.has(key) ? next.delete(key) : next.add(key)
      return next
    })
  const option = (key: keyof FindOptions, label: string) => (
    <label className="flex items-center gap-1.5 text-xs text-fg-2">
      <input type="checkbox" checked={opts[key]} onChange={(e) => setOpts({ ...opts, [key]: e.target.checked })} className="accent-select" />
      {label}
    </label>
  )

  return (
    <Modal
      title={t('Tìm & thay thế')}
      onClose={onClose}
      width="w-[720px]"
      footer={
        <>
          <span className="mr-auto self-center text-xs text-muted">
            {query ? t('{hits} kết quả · {n} sẽ được thay', { hits: hits.length, n: chosen.length }) : t('Nhập chữ cần tìm')}
          </span>
          <Button onClick={onClose}>{t('Đóng')}</Button>
          <Button
            variant="primary"
            disabled={!chosen.length}
            onClick={() => {
              applyReplace(chosen, replacement)
              onClose()
            }}
          >
            {t('Thay thế ({n})', { n: chosen.length })}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          <div className="relative">
            <MagnifyingGlass size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
            <input
              autoFocus
              aria-label={t('Tìm')}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setSkipped(new Set())
              }}
              placeholder={t('Tìm…')}
              className="input pl-8"
            />
          </div>
          <ArrowRight size={14} className="text-muted" aria-hidden />
          <input aria-label={t('Thay bằng')} value={replacement} onChange={(e) => setReplacement(e.target.value)} placeholder={t('Thay bằng… (để trống = xóa)')} className="input" />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs
            variant="segmented"
            value={scope}
            onChange={(s) => {
              setScope(s)
              setSkipped(new Set())
            }}
            tabs={[
              ...(currentPresentationId ? [{ id: 'service' as const, label: t('Buổi nhóm này') }] : []),
              { id: 'services', label: t('Mọi buổi nhóm') },
              { id: 'songs', label: t('Thư viện bài hát') }
            ]}
          />
          <div className="flex items-center gap-3">
            {option('ignoreAccents', t('Không phân biệt dấu (đ = d)'))}
            {option('matchCase', t('Phân biệt hoa/thường'))}
            {option('wholeWord', t('Nguyên từ'))}
          </div>
        </div>
        <p className="text-2xs text-muted">{t(SCOPE_HINT[scope])}</p>

        <ul className="max-h-[45vh] divide-y divide-line overflow-y-auto rounded-md border border-line" aria-label={t('Kết quả tìm')}>
          {query && hits.length === 0 && <li className="px-3 py-6 text-center text-xs text-muted">{t('Không tìm thấy “{query}”.', { query })}</li>}
          {hits.slice(0, MAX_SHOWN).map((h) => (
            <li key={h.key}>
              <label className="flex cursor-pointer items-center gap-3 px-3 py-1.5 hover:bg-raised">
                <input type="checkbox" checked={!skipped.has(h.key)} onChange={() => toggle(h.key)} className="accent-select" />
                <span className="w-44 flex-shrink-0 truncate text-2xs text-muted">{h.where}</span>
                <Snippet hit={h} replacement={replacement} />
              </label>
            </li>
          ))}
          {hits.length > MAX_SHOWN && (
            <li className="px-3 py-2 text-2xs text-muted">{t('Hiển thị {max} kết quả đầu — “Thay thế” vẫn áp cho tất cả {n} chỗ đã chọn.', { max: MAX_SHOWN, n: chosen.length })}</li>
          )}
        </ul>
      </div>
    </Modal>
  )
}

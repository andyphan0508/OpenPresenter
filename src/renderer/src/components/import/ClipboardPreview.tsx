import { sectionColor } from '../../constants/sections'
import type { ImportSlide } from '../../helpers/clipboardImport'
import { sectionTypeOf } from '../../helpers/songMarkdown'
import { t } from '../../i18n'

// Scrollable list of the slides the import will create.
export function ClipboardPreview({ slides }: { slides: ImportSlide[] }) {
  if (!slides.length) return <p className="rounded-md border border-dashed border-line p-4 text-center text-[13px] text-muted">{t('Chưa có slide nào')}</p>
  return (
    <ol aria-label={t('Xem trước slide')} className="grid max-h-64 grid-cols-2 gap-2 overflow-y-auto pr-1">
      {slides.map((s, i) => (
        <li key={i} className="rounded-md border border-line bg-app p-2 text-[12px] leading-snug text-fg">
          <div className="mb-1 flex items-center gap-1.5 text-2xs text-muted">
            <span className="font-mono">{i + 1}</span>
            {s.label && (
              <span className="truncate rounded px-1.5 font-medium text-white" style={{ background: sectionColor(sectionTypeOf(s.label)) }}>
                {s.label}
              </span>
            )}
          </div>
          <p className="whitespace-pre-wrap break-words">{s.content}</p>
        </li>
      ))}
    </ol>
  )
}

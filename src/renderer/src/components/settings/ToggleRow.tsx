import { useId, type ReactNode } from 'react'

// Checkbox with a title and a muted explanation underneath; the whole row is the click target.
export function ToggleRow({ checked, onChange, title, hint }: { checked: boolean; onChange: (on: boolean) => void; title: string; hint?: ReactNode }) {
  const id = useId()
  return (
    <label htmlFor={id} className="flex cursor-pointer items-start gap-3 rounded-lg border border-line bg-surface px-4 py-3 text-[13px] text-fg hover:border-line-strong">
      <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 accent-select" />
      <span className="min-w-0">
        {title}
        {hint && <span className="mt-0.5 block text-2xs text-muted">{hint}</span>}
      </span>
    </label>
  )
}

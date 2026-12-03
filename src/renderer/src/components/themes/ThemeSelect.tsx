import { useMemo } from 'react'
import { groupThemes } from '../../helpers/themeFolders'
import { useStore } from '../../store'

export const NO_THEME = '__none'

// Native theme picker grouped by folder (<optgroup>), uncategorized last.
// allowNone = label of an extra "no theme" option (value NO_THEME); placeholder = disabled hint shown while value is ''.
export function ThemeSelect({ value, onChange, allowNone, placeholder, id, className = 'input', 'aria-label': ariaLabel }: {
  value: string
  onChange: (value: string) => void
  allowNone?: string
  placeholder?: string
  id?: string
  className?: string
  'aria-label'?: string
}) {
  const themes = useStore((s) => s.themes)
  const folders = useStore((s) => s.themeFolders)
  const groups = useMemo(() => groupThemes(themes, folders), [themes, folders])
  const flat = groups.length === 1 && groups[0].id === null // no folders in use: plain list

  return (
    <select id={id} aria-label={ariaLabel} value={value} onChange={(e) => onChange(e.target.value)} className={className}>
      {placeholder && <option value="" disabled>{placeholder}</option>}
      {allowNone && <option value={NO_THEME}>{allowNone}</option>}
      {groups.map((g) => {
        const options = g.themes.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)
        return flat ? options : <optgroup key={g.id ?? 'none'} label={g.label}>{options}</optgroup>
      })}
    </select>
  )
}

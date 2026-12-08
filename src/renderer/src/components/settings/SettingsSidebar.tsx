import type { KeyboardEvent } from 'react'
import type { SettingsSection } from '../../helpers/settingsSections'
import { t } from '../../i18n'
import { sectionMeta } from './sectionMeta'

// Vertical icon + label list (WAI-ARIA tabs): arrows move between sections, Home/End jump to the ends.
export function SettingsSidebar({ value, onChange }: { value: SettingsSection; onChange: (s: SettingsSection) => void }) {
  const sections = sectionMeta()
  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    const i = sections.findIndex((s) => s.id === value)
    const next = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: sections.length - 1 }[e.key]
    if (next === undefined) return
    e.preventDefault()
    const target = sections[(next + sections.length) % sections.length]
    onChange(target.id)
    e.currentTarget.ownerDocument.getElementById(`settings-tab-${target.id}`)?.focus()
  }
  return (
    <nav role="tablist" aria-orientation="vertical" aria-label={t('Các mục cài đặt')} onKeyDown={onKeyDown} className="flex w-52 flex-shrink-0 flex-col gap-0.5 overflow-y-auto border-r border-line bg-chrome p-2">
      {sections.map((s) => {
        const active = s.id === value
        return (
          <button
            key={s.id}
            id={`settings-tab-${s.id}`}
            type="button"
            role="tab"
            aria-selected={active}
            aria-controls="settings-panel"
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(s.id)}
            className={`flex h-10 items-center gap-3 rounded-md px-3 text-left text-[13px] font-medium cursor-pointer transition-colors duration-150 ${
              active ? 'bg-select/20 text-fg ring-1 ring-select/50' : 'text-fg-2 hover:bg-raised hover:text-fg'
            }`}
          >
            <span aria-hidden className={`flex-shrink-0 ${active ? 'text-select' : 'text-muted'}`}>{s.icon}</span>
            <span className="truncate">{s.label}</span>
          </button>
        )
      })}
    </nav>
  )
}

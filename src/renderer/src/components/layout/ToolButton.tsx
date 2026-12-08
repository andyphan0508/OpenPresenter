import type { ReactNode } from 'react'

interface ToolButtonProps {
  label: string
  icon: ReactNode
  onClick?: () => void
  active?: boolean // pressed / current
  on?: boolean // status dot lit (screen toggles)
  hasDot?: boolean
  disabled?: boolean
  title?: string
  caret?: boolean
  'aria-haspopup'?: 'menu' | 'dialog'
  'aria-expanded'?: boolean
}

// Toolbar button: icon over a short label, 60×48 hit area.
export function ToolButton({ label, icon, onClick, active, on, hasDot, disabled, title, caret, ...aria }: ToolButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      title={title ?? label}
      {...aria}
      className={`no-drag relative flex h-12 min-w-[60px] flex-shrink-0 flex-col items-center justify-center gap-0.5 rounded-md px-2 text-[11px] font-medium leading-none cursor-pointer transition-colors duration-150
        disabled:cursor-not-allowed disabled:opacity-35 ${active ? 'bg-select/20 text-fg shadow-sm ring-1 ring-select/50' : 'text-fg-2 hover:bg-raised hover:text-fg'}`}
    >
      <span className="relative">
        {icon}
        {hasDot && <span aria-hidden className={`absolute -right-1.5 -top-1 h-2 w-2 rounded-full ring-2 ring-chrome ${on ? 'bg-ok' : 'bg-faint'}`} />}
      </span>
      <span className="whitespace-nowrap">
        {label}
        {caret && <span aria-hidden> ▾</span>}
      </span>
    </button>
  )
}

export const ToolDivider = () => <div aria-hidden className="mx-1.5 h-8 w-px flex-shrink-0 bg-line-strong" />

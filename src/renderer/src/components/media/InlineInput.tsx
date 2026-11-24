import { useState } from 'react'

// Small rename field: Enter / blur commits, Esc cancels. Empty or unchanged = cancel.
export function InlineInput({ initial, label, onDone, className = '' }: { initial: string; label: string; onDone: (name: string | null) => void; className?: string }) {
  const [value, setValue] = useState(initial)
  const finish = (v: string | null) => onDone(v && v.trim() && v.trim() !== initial ? v.trim() : null)
  return (
    <input
      autoFocus
      value={value}
      aria-label={label}
      onFocus={(e) => e.currentTarget.select()}
      onChange={(e) => setValue(e.target.value)}
      onBlur={() => finish(value)}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        e.stopPropagation() // typing here must never trigger show shortcuts
        if (e.key === 'Enter') finish(value)
        if (e.key === 'Escape') onDone(null)
      }}
      className={`input h-6 py-0 text-xs ${className}`}
    />
  )
}

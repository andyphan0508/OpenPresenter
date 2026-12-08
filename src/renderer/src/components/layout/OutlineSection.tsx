import { CaretDown, CaretRight } from '@phosphor-icons/react'
import { useState, type ReactNode } from 'react'

// Collapsible block of the left outline: small caps title, row actions on the right.
export function OutlineSection({ title, actions, children }: { title: string; actions?: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(true)
  return (
    <section aria-label={title}>
      <div className="flex h-7 items-center gap-1 px-2">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className="flex min-w-0 flex-1 items-center gap-1 rounded text-left cursor-pointer text-muted hover:text-fg"
        >
          {open ? <CaretDown size={11} weight="bold" /> : <CaretRight size={11} weight="bold" />}
          <h3 className="panel-title truncate">{title}</h3>
        </button>
        <span className="flex gap-0.5">{actions}</span>
      </div>
      {open && children}
    </section>
  )
}

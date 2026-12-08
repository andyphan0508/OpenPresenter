import { useEffect, useRef, useState, type ReactNode } from 'react'

// Trigger + floating panel with arbitrary content; closes on outside click or Escape.
export function Popover({ trigger, children, align = 'left' }: { trigger: (toggle: () => void, open: boolean) => ReactNode; children: ReactNode; align?: 'left' | 'right' }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={ref} className="relative">
      {trigger(() => setOpen((o) => !o), open)}
      {open && <div className={`absolute z-40 mt-1 w-64 rounded-lg border border-line-strong bg-panel p-3 shadow-xl ${align === 'right' ? 'right-0' : 'left-0'}`}>{children}</div>}
    </div>
  )
}

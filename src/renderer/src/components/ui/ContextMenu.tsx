import { CaretRight, Check } from '@phosphor-icons/react'
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useOwnerDocument, useOwnerWindow } from '../../hooks/useOwnerDocument'

export interface MenuEntry {
  label: string
  icon?: ReactNode
  hint?: string // shortcut text, right-aligned
  color?: string // color swatch instead of an icon
  checked?: boolean
  disabled?: boolean
  danger?: boolean
  onSelect?: () => void
  submenu?: MenuItems
}
export type MenuItems = (MenuEntry | 'separator' | false | null | undefined)[]

const F_KEYS = /^F([1-9]|1[0-2])$/ // clear keys keep working with a menu open — the screen can always be blanked

// Right-click menu (ProPresenter-style). While open it owns the keyboard: Esc / arrows / letters / digits
// never reach the show shortcuts (Esc would blank the screen, arrows would change slides).
export function useContextMenu() {
  const [menu, setMenu] = useState<{ x: number; y: number; items: MenuItems } | null>(null)
  const open = (e: MouseEvent, items: MenuItems) => {
    e.preventDefault()
    e.stopPropagation()
    setMenu({ x: e.clientX, y: e.clientY, items })
  }
  const element = menu ? <ContextMenu x={menu.x} y={menu.y} items={menu.items} onClose={() => setMenu(null)} /> : null
  return { openMenu: open, menuElement: element }
}

function ContextMenu({ x, y, items, onClose }: { x: number; y: number; items: MenuItems; onClose: () => void }) {
  const root = useRef<HTMLDivElement>(null)
  const doc = useOwnerDocument()
  const win = useOwnerWindow()
  const previous = useRef(doc.activeElement as HTMLElement | null) // focus goes back here on close
  const done = () => {
    onClose()
    previous.current?.focus?.()
  }

  useEffect(() => {
    // Menu items sit in a wrapper next to their submenu: <div role=none><button role=menuitem/><submenu/></div>
    const items = () => [...(doc.activeElement?.closest('[role=menu]') ?? root.current!).querySelectorAll<HTMLElement>(':scope > [role=none] > [role^=menuitem]:not([aria-disabled=true])')]
    const onKey = (e: KeyboardEvent) => {
      if (F_KEYS.test(e.key)) return close()
      e.preventDefault()
      e.stopPropagation()
      const list = items()
      const at = list.indexOf(doc.activeElement as HTMLElement)
      const active = doc.activeElement as HTMLElement | null
      switch (e.key) {
        case 'Escape':
        case 'ArrowLeft': {
          const parent = active?.closest('[role=menu]')?.parentElement?.querySelector<HTMLElement>(':scope > [role^=menuitem]')
          if (parent) return parent.focus(), parent.dispatchEvent(new CustomEvent('op-close-sub'))
          if (e.key === 'Escape') close()
          return
        }
        case 'ArrowDown':
          return list[(at + 1) % list.length]?.focus()
        case 'ArrowUp':
          return list[(at - 1 + list.length) % list.length]?.focus()
        case 'ArrowRight':
          return active?.getAttribute('aria-haspopup') ? active.dispatchEvent(new CustomEvent('op-open-sub')) : undefined
        case 'Enter':
        case ' ':
          return active?.click()
        case 'Tab':
          return close()
      }
    }
    const onDown = (e: Event) => !root.current?.contains(e.target as Node) && close()
    const close = () => {
      onClose()
      previous.current?.focus?.()
    }
    win.addEventListener('keydown', onKey, true)
    win.addEventListener('mousedown', onDown, true)
    win.addEventListener('scroll', close, true)
    win.addEventListener('resize', close)
    win.addEventListener('blur', close)
    root.current?.querySelector<HTMLElement>('[role^=menuitem]:not([aria-disabled=true])')?.focus()
    return () => {
      win.removeEventListener('keydown', onKey, true)
      win.removeEventListener('mousedown', onDown, true)
      win.removeEventListener('scroll', close, true)
      win.removeEventListener('resize', close)
      win.removeEventListener('blur', close)
    }
  }, [onClose, doc, win])

  return createPortal(
    <div ref={root} className="app-ui">
      <Panel items={items} x={x} y={y} onDone={done} />
    </div>,
    doc.body
  )
}

function Panel({ items, x, y, onDone, flipFrom }: { items: MenuItems; x: number; y: number; onDone: () => void; flipFrom?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const win = useOwnerWindow()
  const [pos, setPos] = useState({ left: x, top: y })
  const [openSub, setOpenSub] = useState<number | null>(null)

  // Keep inside the window; a submenu that doesn't fit on the right opens to the left of its parent.
  useLayoutEffect(() => {
    const r = ref.current!.getBoundingClientRect()
    let left = x
    if (left + r.width > win.innerWidth - 4) left = flipFrom !== undefined ? flipFrom - r.width : win.innerWidth - r.width - 4
    const top = Math.max(4, Math.min(y, win.innerHeight - r.height - 4))
    setPos({ left: Math.max(4, left), top })
  }, [x, y, flipFrom])

  const entries = items.filter(Boolean) as (MenuEntry | 'separator')[]
  return (
    <div
      ref={ref}
      role="menu"
      className="op-pop-in fixed z-[100] min-w-[200px] max-w-[320px] rounded-lg border border-line-strong bg-panel py-1 text-[13px] text-fg shadow-2xl"
      style={pos}
      onContextMenu={(e) => e.preventDefault()}
    >
      {entries.map((it, i) =>
        it === 'separator' ? (
          <div key={i} role="separator" className="my-1 h-px bg-line" />
        ) : (
          <Item key={i} it={it} open={openSub === i} setOpen={(o) => setOpenSub(o ? i : null)} onDone={onDone} />
        )
      )}
    </div>
  )
}

function Item({ it, open, setOpen, onDone }: { it: MenuEntry; open: boolean; setOpen: (o: boolean) => void; onDone: () => void }) {
  const ref = useRef<HTMLButtonElement>(null)
  const sub = !!it.submenu?.some(Boolean)

  useEffect(() => {
    const el = ref.current!
    const openIt = () => {
      setOpen(true)
      requestAnimationFrame(() => el.parentElement?.querySelector<HTMLElement>(':scope > [role=menu] [role^=menuitem]:not([aria-disabled=true])')?.focus())
    }
    const closeIt = () => setOpen(false)
    el.addEventListener('op-open-sub', openIt)
    el.addEventListener('op-close-sub', closeIt)
    return () => {
      el.removeEventListener('op-open-sub', openIt)
      el.removeEventListener('op-close-sub', closeIt)
    }
  }, [setOpen])

  const rect = open ? ref.current?.getBoundingClientRect() : undefined
  return (
    <div role="none">
      <button
        ref={ref}
        type="button"
        role={it.checked !== undefined ? 'menuitemcheckbox' : 'menuitem'}
        tabIndex={-1}
        aria-disabled={it.disabled || undefined}
        aria-haspopup={sub || undefined}
        aria-expanded={sub ? open : undefined}
        aria-checked={it.checked}
        onMouseEnter={() => {
          ref.current?.focus()
          setOpen(sub)
        }}
        onClick={(e) => {
          e.stopPropagation()
          if (it.disabled) return
          if (sub) return setOpen(true) // hover already opened it — a click must not close it again
          onDone()
          it.onSelect?.()
        }}
        className={`relative flex w-full items-center gap-2 px-3 py-1.5 text-left outline-none ${
          it.disabled ? 'cursor-default text-faint' : `cursor-pointer focus:bg-select focus:text-white ${it.danger ? 'text-danger' : ''}`
        }`}
      >
        <span className="flex w-4 flex-shrink-0 justify-center">
          {it.checked ? <Check size={13} weight="bold" /> : it.color ? <span className="h-3 w-3 rounded-full ring-1 ring-black/20" style={{ background: it.color }} /> : it.icon}
        </span>
        <span className="min-w-0 flex-1 truncate">{it.label}</span>
        {it.hint && <span className="text-2xs opacity-60">{it.hint}</span>}
        {sub && <CaretRight size={12} className="opacity-70" />}
      </button>
      {sub && open && rect && <Panel items={it.submenu!} x={rect.right - 2} y={rect.top - 5} flipFrom={rect.left + 2} onDone={onDone} />}
    </div>
  )
}

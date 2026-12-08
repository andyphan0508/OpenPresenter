import { useEffect, useState } from 'react'
import { followStyles, syncStyles } from '../helpers/childDocument'
import { raiseSettingsWindow } from '../api/menu'

// Frame name allowed by the main process (src/main/windows/mainWindow.ts).
const FRAME = 'op-settings'
let child: Window | null = null // survives the App remount that a language change causes

const live = () => (child && !child.closed ? child : null)
window.addEventListener('pagehide', () => live()?.close()) // main window going away takes the settings window with it

// Opens (or re-focuses) the settings window while `open`; returns the element React should portal into.
// `focusTick` changes on every openSettings() so a second open brings the existing window forward.
// The window is closed when `open` turns false; closing it by hand calls onClosed.
export function useSettingsWindow(open: boolean, focusTick: number, onClosed: () => void): HTMLElement | null {
  const [root, setRoot] = useState<HTMLElement | null>(null)

  useEffect(() => {
    if (!open) {
      live()?.close()
      child = null
      setRoot(null)
      return
    }
    const w = live() ?? window.open('about:blank', FRAME, 'width=900,height=640')
    if (!w) return onClosed() // popup refused
    child = w
    let el = w.document.getElementById('settings-root')
    if (!el) {
      el = w.document.createElement('div')
      el.id = 'settings-root'
      w.document.body.appendChild(el)
    }
    syncStyles(document, w.document)
    const stopStyles = followStyles(document, w.document)
    const closed = () => {
      child = null
      onClosed()
    }
    w.addEventListener('pagehide', closed)
    setRoot(el)
    return () => {
      stopStyles()
      w.removeEventListener('pagehide', closed)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- onClosed is a stable store action
  }, [open])

  useEffect(() => {
    if (open && live()) raiseSettingsWindow()
  }, [open, focusTick])

  return root
}

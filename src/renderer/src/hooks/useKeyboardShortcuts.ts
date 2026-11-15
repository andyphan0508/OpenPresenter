import { useEffect } from 'react'
import { isContiguous, serviceItems, shownItems } from '../helpers/serviceItems'
import { runLogo, runShowCommand } from '../store/commands'
import type { AppState } from '../store'
import { useStore } from '../store'
import { commitStep, redo, undo } from '../store/history'
import type { ClearTarget } from '../types'

// ProPresenter clear keys. They work even while typing — the operator must always be able to blank the screen.
const CLEAR_KEYS: Record<string, ClearTarget> = { F1: 'all', F2: 'text', F3: 'media', F4: 'props', F5: 'messages' }

const isTyping = (el: EventTarget | null) =>
  el instanceof HTMLElement && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName))

export function useKeyboardShortcuts(): void {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'F6') {
        e.preventDefault()
        return runLogo()
      }
      const clear = CLEAR_KEYS[e.key]
      if (clear) {
        e.preventDefault()
        return runShowCommand({ type: 'clear', what: clear })
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault()
        return useStore.getState().openDialog('findReplace')
      }
      if (isTyping(e.target)) return
      const st = useStore.getState()
      const pres = st.getCurrentPresentation()
      if (e.metaKey || e.ctrlKey || e.altKey) return

      // With slides selected, Esc / Delete act on the selection — never on the output.
      // Only while the grid (and its bulk bar) is on screen and the ids belong to the open service.
      const shown = visibleSlideIds(st)
      const ids = st.selectedSlideIds.filter((id) => shown.includes(id))
      if (st.mode === 'show' && ids.length) {
        if (e.key === 'Escape') return st.clearSlideSelection()
        if ((e.key === 'Delete' || e.key === 'Backspace') && pres) {
          e.preventDefault()
          const n = ids.length
          commitStep()
          st.deleteSlides(pres.id, ids)
          return st.showToast(`Đã xóa ${n} slide`, true)
        }
      }

      if (['ArrowRight', 'ArrowDown', ' ', 'PageDown'].includes(e.key)) {
        e.preventDefault()
        runShowCommand({ type: 'next' })
      } else if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key)) {
        e.preventDefault()
        runShowCommand({ type: 'prev' })
      } else if (e.key === 'Escape') {
        runShowCommand({ type: 'clear', what: 'all' })
      }
    }
    window.addEventListener('keydown', onKey)
    const offEdit = window.api.edit.onCommand(onEditCommand)
    return () => {
      window.removeEventListener('keydown', onKey)
      offEdit()
    }
  }, [])
}

// ⌘Z / ⇧⌘Z / ⌘A arrive from the app menu: inside a text field they act on the text,
// elsewhere on the documents (undo history) or the slide grid (select all slides).
function onEditCommand(command: 'undo' | 'redo' | 'selectAll'): void {
  if (isTyping(document.activeElement)) return void document.execCommand(command)
  if (command === 'undo') return void undo()
  if (command === 'redo') return void redo()
  const st = useStore.getState()
  const pres = st.getCurrentPresentation()
  if (st.mode === 'show' && pres) st.setSlideSelection(visibleSlideIds(st))
}

// Slides actually on screen in the grid (Pro6 non-contiguous shows one item) — selection never reaches hidden ones.
function visibleSlideIds(st: AppState): string[] {
  const pres = st.getCurrentPresentation()
  if (!pres) return []
  return shownItems(serviceItems(pres.slides), isContiguous(st.settings), st.currentSlideId).flatMap((i) => i.slides.map((x) => x.id))
}

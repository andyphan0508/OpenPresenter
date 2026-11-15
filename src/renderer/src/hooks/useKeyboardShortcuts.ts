import { useEffect } from 'react'
import { hotKeyTarget } from '../helpers/hotKeys'
import { isContiguous, visibleSlides } from '../helpers/serviceItems'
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

      // ProPresenter 6 slide picking (Show mode, no dialog open): "12" + Enter → slide 12; a letter → its hot key.
      // Handled before the selection keys so Esc / Backspace while typing a number never touch slides or output.
      if (st.mode === 'show' && pres && !document.querySelector('[role=dialog]')) {
        if (/^[0-9]$/.test(e.key)) {
          e.preventDefault()
          return typeJumpDigit(e.key)
        }
        if (st.slideJump) {
          if (e.key === 'Enter') return void (e.preventDefault(), finishJump())
          if (e.key === 'Escape') return endJump()
          if (e.key === 'Backspace') return void (e.preventDefault(), st.setSlideJump(st.slideJump.slice(0, -1)))
        }
        if (/^[a-z]$/i.test(e.key)) {
          const target = hotKeyTarget(pres.slides, e.key.toLowerCase(), st.liveSlideId ?? st.currentSlideId)
          if (target) return void (e.preventDefault(), st.goLive(target.id))
        }
      }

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

// Slides actually on screen in the grid (Pro6 non-contiguous shows one item), in tile-number order —
// selection and number jumps never reach hidden ones.
function visibleSlideIds(st: AppState): string[] {
  const pres = st.getCurrentPresentation()
  return pres ? visibleSlides(pres.slides, isContiguous(st.settings), st.currentSlideId).map((x) => x.id) : []
}

// Number jump: like ProPresenter, the typed number waits 2 s for the next digit or Enter, then closes.
const JUMP_MS = 2000
let jumpTimer: ReturnType<typeof setTimeout> | undefined

function typeJumpDigit(digit: string): void {
  const st = useStore.getState()
  st.setSlideJump((st.slideJump + digit).replace(/^0+/, '').slice(-4))
  clearTimeout(jumpTimer)
  jumpTimer = setTimeout(endJump, JUMP_MS)
}

function endJump(): void {
  clearTimeout(jumpTimer)
  useStore.getState().setSlideJump('')
}

function finishJump(): void {
  const st = useStore.getState()
  const n = Number(st.slideJump)
  const id = visibleSlideIds(st)[n - 1]
  endJump()
  if (id) st.goLive(id)
  else st.showToast(`Không có slide số ${n}`)
}

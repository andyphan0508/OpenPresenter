import { useEffect } from 'react'
import { hotKeyTarget } from '../helpers/hotKeys'
import { songPreviewSlides } from '../helpers/libraryShow'
import { isContiguous, visibleSlides } from '../helpers/serviceItems'
import { deleteSlidesSafely, runLogo, runShowCommand } from '../store/commands'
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
      // A context menu owns the keyboard while open: Esc / arrows / letters must not reach the output.
      if (document.querySelector('[role=menu]')) return
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault()
        return useStore.getState().openDialog('findReplace')
      }
      if (isTyping(e.target)) return
      const st = useStore.getState()
      const pres = st.getCurrentPresentation()
      // ⌘C / ⌘X / ⌘V on slides (selection, else the current slide) — same as the slide menu.
      if ((e.metaKey || e.ctrlKey) && st.mode === 'show' && pres && /^[cxv]$/.test(e.key.toLowerCase()) && !document.querySelector('[role=dialog]')) {
        const shown = visibleSlideIds(st)
        const sel = st.selectedSlideIds.filter((id) => shown.includes(id))
        const ids = sel.length ? sel : st.currentSlideId && shown.includes(st.currentSlideId) ? [st.currentSlideId] : []
        const k = e.key.toLowerCase()
        e.preventDefault()
        if (k === 'v') {
          if (!st.clipboard.length) return
          commitStep()
          st.pasteSlides(pres.id, st.clipboard, ids[ids.length - 1] ?? null)
          return st.showToast(`Đã dán ${st.clipboard.length} slide`, true)
        }
        if (!ids.length) return
        st.copySlides(pres.slides.filter((x) => ids.includes(x.id)))
        return k === 'x' ? deleteSlidesSafely(pres.id, ids) : st.showToast(`Đã sao chép ${ids.length} slide`)
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return

      // ProPresenter 6 slide picking (Show mode, no dialog open): "12" + Enter → slide 12; a letter → its hot key.
      // Handled before the selection keys so Esc / Backspace while typing a number never touch slides or output.
      if (st.mode === 'show' && (pres || libraryPreviews(st)) && !document.querySelector('[role=dialog]')) {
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
          const lib = libraryPreviews(st)
          const target = hotKeyTarget(lib?.slides ?? pres!.slides, e.key.toLowerCase(), st.liveSlideId ?? (lib ? null : st.currentSlideId))
          if (target) return void (e.preventDefault(), target.disabled ? st.showToast(`Slide phím ${e.key.toUpperCase()} đang tắt`) : goLiveSlide(st, lib, target.id))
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
          return deleteSlidesSafely(pres.id, ids)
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
  const lib = libraryPreviews(st)
  const slide = lib ? lib.slides[n - 1] : st.getCurrentPresentation()?.slides.find((x) => x.id === visibleSlideIds(st)[n - 1])
  endJump()
  if (!slide) st.showToast(`Không có slide số ${n}`)
  else if (slide.disabled) st.showToast(`Slide ${n} đang tắt`)
  else goLiveSlide(st, lib, slide.id)
}

// While a library song is open in the center, hot keys / number jumps address its preview slides.
function libraryPreviews(st: AppState) {
  const song = st.mode === 'show' && st.leftTab === 'library' ? st.songs.find((x) => x.id === st.selectedSongId) : undefined
  return song ? { song, slides: songPreviewSlides(song, st.settings.songThemeId, st.settings.autoHotKeys) } : null
}

function goLiveSlide(st: AppState, lib: ReturnType<typeof libraryPreviews>, id: string): void {
  if (lib) st.goLiveLibrary(lib.song, lib.slides, id)
  else st.goLive(id)
}

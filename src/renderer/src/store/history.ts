import { useStore, type AppState } from './index'

// Undo covers documents only — live output, selection and preferences are not undoable.
// Timers are left out: start/pause writes them, and ⌘Z must never stop a countdown that is on screen.
const DOC_KEYS = ['presentations', 'songs', 'themes', 'media', 'props', 'messages'] as const
type Doc = Pick<AppState, (typeof DOC_KEYS)[number]>

const LIMIT = 100
// Changes closer together than this merge into one step (typing in a field, a drag of a slider).
const MERGE_MS = 800

const pick = (s: AppState): Doc => Object.fromEntries(DOC_KEYS.map((k) => [k, s[k]])) as Doc
const same = (a: AppState, b: AppState) => DOC_KEYS.every((k) => a[k] === b[k])

let past: Doc[] = []
let future: Doc[] = []
let lastChange = 0
let restoring = false
let breakNext = false

// Start recording after the saved state is loaded, so loading itself is not an undo step.
export function startHistory(): void {
  useStore.subscribe((state, prev) => {
    if (restoring || same(state, prev)) return
    const now = Date.now()
    if (breakNext || now - lastChange > MERGE_MS) {
      past.push(pick(prev))
      if (past.length > LIMIT) past.shift()
    }
    breakNext = false
    lastChange = now
    future = []
  })
}

// The next change starts its own undo step even if it follows quickly (bulk actions call this).
export const commitStep = () => {
  breakNext = true
}

function restore(from: Doc[], to: Doc[]): boolean {
  const doc = from.pop()
  if (!doc) return false
  to.push(pick(useStore.getState()))
  restoring = true
  useStore.setState(doc)
  restoring = false
  breakNext = true
  return true
}

export const undo = () => restore(past, future)
export const redo = () => restore(future, past)
export const canUndo = () => past.length > 0
export const canRedo = () => future.length > 0

// For checks: forget everything.
export function resetHistory(): void {
  past = []
  future = []
  lastChange = 0
  breakNext = false
}

import { useStore, type AppState } from './index'

// Undo covers documents only — live output, selection and preferences are not undoable.
// Timers are left out: start/pause writes them, and ⌘Z must never stop a countdown that is on screen.
const DOC_KEYS = ['presentations', 'songs', 'themes', 'themeFolders', 'media', 'props', 'messages', 'audioPlaylists'] as const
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

// For background bookkeeping (e.g. measured video cost) that must not become an undo step.
export function untracked(fn: () => void): void {
  const was = restoring
  restoring = true
  try {
    fn()
  } finally {
    restoring = was
  }
}

// Documents changed under the selection: keep what still exists, open a service that came back
// (undo of a delete, redo of a duplicate), and never leave the output pointing at a slide that is gone.
function reconcile(prev: AppState, doc: Doc): Partial<AppState> {
  const s = useStore.getState()
  const had = new Set(prev.presentations.map((p) => p.id))
  const back = doc.presentations.find((p) => !had.has(p.id))
  const exists = (id: string | null) => !!id && doc.presentations.some((p) => p.id === id)
  const current = back?.id ?? (exists(s.currentPresentationId) ? s.currentPresentationId : (doc.presentations[0]?.id ?? null))
  const slides = doc.presentations.find((p) => p.id === current)?.slides ?? []
  const liveOk = !!s.liveSlideId && (!!s.libraryShow?.slides.some((x) => x.id === s.liveSlideId) || doc.presentations.some((p) => p.slides.some((x) => x.id === s.liveSlideId)))
  return {
    currentPresentationId: current,
    currentSlideId: slides.some((x) => x.id === s.currentSlideId) ? s.currentSlideId : (slides[0]?.id ?? null),
    selectedSlideIds: s.selectedSlideIds.filter((id) => slides.some((x) => x.id === id)),
    ...(liveOk ? {} : { liveSlideId: null, livePresentationId: null })
  }
}

function restore(from: Doc[], to: Doc[]): boolean {
  const doc = from.pop()
  if (!doc) return false
  const prev = useStore.getState()
  to.push(pick(prev))
  restoring = true
  useStore.setState(doc)
  useStore.setState(reconcile(prev, doc))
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

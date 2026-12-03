import { useStore } from '../../store'
import { commitStep } from '../../store/history'

// Show a just-created slide (after React rendered it) without going live.
const reveal = (id: string) =>
  requestAnimationFrame(() => document.querySelector(`[data-slide-id="${id}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }))

// A stack that gets a new slide must be open to show it.
const expand = (key: string) => {
  const s = useStore.getState()
  if (s.collapsedItems.includes(key)) s.setCollapsedItems(s.collapsedItems.filter((k) => k !== key))
}

export function addToStack(presId: string, itemKey: string, afterSlideId?: string) {
  commitStep()
  const id = useStore.getState().addSlideToItem(presId, itemKey, afterSlideId)
  if (!id) return
  expand(itemKey)
  reveal(id)
}

export function addStack(presId: string, afterItemKey: string | null) {
  commitStep()
  const id = useStore.getState().addStackAfter(presId, afterItemKey)
  if (id) reveal(id)
}

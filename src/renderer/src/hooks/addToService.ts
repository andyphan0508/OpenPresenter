import { useStore } from '../store'
import { commitStep } from '../store/history'

// Add content to the open service with feedback: undoable toast, or a hint when none is open.
export function addToService(title: string, add: (presId: string) => string | undefined): string | undefined {
  const { currentPresentationId: id, presentations, showToast } = useStore.getState()
  const pres = presentations.find((p) => p.id === id)
  if (!id || !pres) return void showToast('Mở hoặc tạo một buổi nhóm trước')
  commitStep()
  const first = add(id)
  showToast(`Đã thêm “${title}” vào ${pres.name}`, true)
  return first
}

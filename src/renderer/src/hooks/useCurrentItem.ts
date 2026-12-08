import { itemOfSlide } from '../helpers/serviceItems'
import { useStore } from '../store'
import { useCurrentPresentation } from './useSelectors'

// The open service and the service item (stack) holding the current slide, if any.
export function useCurrentItem() {
  const pres = useCurrentPresentation()
  const currentSlideId = useStore((s) => s.currentSlideId)
  const item = pres && currentSlideId ? itemOfSlide(pres.slides, currentSlideId) : undefined
  return { pres, item }
}

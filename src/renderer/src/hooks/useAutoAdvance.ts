import { useEffect } from 'react'
import { useStore } from '../store'
import { useLivePresentation, useLiveSlide } from './useSelectors'

// Slides / service items that move on by themselves: a slide's "Go to Next" timer (duration), or the
// item's auto-advance (announcement loops, song timings). Disabled slides are skipped.
export function useAutoAdvance(): void {
  const live = useLiveSlide()
  const pres = useLivePresentation() // the service on air, even while another is open
  const textVisible = useStore((s) => s.layers.text)
  const goLive = useStore((s) => s.goLive)

  useEffect(() => {
    if (!live || !pres || !textVisible) return
    // Per-slide "Go to Next" (slide.duration) wins; else the item's auto-advance (with optional loop).
    if (live.duration > 0) {
      const id = setTimeout(() => useStore.getState().goNext(), live.duration * 1000)
      return () => clearTimeout(id)
    }
    const auto = live.group?.autoAdvance
    if (!auto || auto.seconds <= 0) return
    const groupSlides = pres.slides.filter((s) => s.group?.id === live.group!.id && !s.disabled)
    const idx = groupSlides.findIndex((s) => s.id === live.id)
    const next = groupSlides[idx + 1] ?? (auto.loop ? groupSlides[0] : undefined)
    if (!next || next.id === live.id) return
    const id = setTimeout(() => goLive(next.id), auto.seconds * 1000)
    return () => clearTimeout(id)
  }, [live, pres, textVisible, goLive])
}

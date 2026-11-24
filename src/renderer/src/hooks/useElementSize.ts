import { useLayoutEffect, useRef, useState } from 'react'

// Size of the referenced element, tracked with ResizeObserver. Measured once before the first paint,
// so a slide that just went live is drawn in its first frame (not one frame later at scale 0).
export function useElementSize<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [size, setSize] = useState({ width: 0, height: 0 })
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    if (el.clientWidth) setSize({ width: el.clientWidth, height: el.clientHeight }) // consumers have no padding
    const obs = new ResizeObserver(([entry]) => setSize({ width: entry.contentRect.width, height: entry.contentRect.height }))
    obs.observe(el)
    return () => obs.disconnect()
  }, [])
  return [ref, size] as const
}

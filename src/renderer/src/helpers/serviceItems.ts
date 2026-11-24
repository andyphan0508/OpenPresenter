import type { Slide, SlideGroup } from '../types'

// Service order: consecutive slides sharing a group form one item; ungrouped slides stand alone.
export interface ServiceItem {
  key: string
  group?: SlideGroup
  slides: Slide[]
}

export function serviceItems(slides: Slide[]): ServiceItem[] {
  const items: ServiceItem[] = []
  for (const slide of slides) {
    const last = items[items.length - 1]
    if (slide.group && last?.group?.id === slide.group.id) last.slides.push(slide)
    else items.push({ key: slide.group?.id ?? slide.id, group: slide.group, slides: [slide] })
  }
  return items
}

export function moveItem(slides: Slide[], key: string, dir: -1 | 1): Slide[] {
  const items = serviceItems(slides)
  const idx = items.findIndex((i) => i.key === key)
  const target = idx + dir
  if (idx < 0 || target < 0 || target >= items.length) return slides
  ;[items[idx], items[target]] = [items[target], items[idx]]
  return items.flatMap((i) => i.slides)
}

export const removeItem = (slides: Slide[], key: string) =>
  serviceItems(slides).filter((i) => i.key !== key).flatMap((i) => i.slides)

export const itemOfSlide = (slides: Slide[], slideId: string) =>
  serviceItems(slides).find((i) => i.slides.some((s) => s.id === slideId))

// Is the grid showing the whole service? Pro7 layout always; Pro6 only with "Liền mạch" on.
export const isContiguous = (settings: { uiLayout: string; contiguous: boolean }) => settings.uiLayout !== 'pro6' || settings.contiguous

// Slides on screen in the grid, in tile-number order (tile N = index N-1).
export const visibleSlides = (slides: Slide[], contiguous: boolean, currentSlideId: string | null) =>
  shownItems(serviceItems(slides), contiguous, currentSlideId).flatMap((i) => i.slides)

// Items the slide grid shows: all of them (contiguous) or only the one holding the current slide (ProPresenter 6).
export function shownItems(items: ServiceItem[], contiguous: boolean, currentSlideId: string | null): ServiceItem[] {
  if (contiguous) return items
  const current = items.find((i) => i.slides.some((s) => s.id === currentSlideId)) ?? items[0]
  return current ? [current] : []
}

// Drag & drop in the service order: put item `key` before `beforeKey` (null = at the end).
export function moveItemTo(slides: Slide[], key: string, beforeKey: string | null): Slide[] {
  const items = serviceItems(slides)
  const item = items.find((i) => i.key === key)
  if (!item || key === beforeKey) return slides
  const rest = items.filter((i) => i.key !== key)
  const at = beforeKey ? rest.findIndex((i) => i.key === beforeKey) : rest.length
  if (at < 0) return slides
  rest.splice(at, 0, item)
  return rest.flatMap((i) => i.slides)
}

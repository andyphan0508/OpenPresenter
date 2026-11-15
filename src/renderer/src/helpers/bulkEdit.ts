import type { Slide, SlideBackground, SlideTransition, Theme } from '../types'
import { sectionTypeOf } from './songMarkdown'
import { detachTheme } from './theme'

// Slide transforms for bulk edits on a multi-selection. Each returns a new slide.

// null = "Không theme": keep the current look as the slide's own style.
export const withTheme = (themeId: string | null, themes: Theme[]) => (slide: Slide): Slide =>
  themeId ? { ...slide, themeId } : slide.themeId ? detachTheme(slide, themes) : slide

export const withTransition = (transition: SlideTransition) => (slide: Slide): Slide => ({ ...slide, transition })

// A themed slide takes its background from the theme, so it is unlinked first (text keeps its look).
export const withBackground = (background: SlideBackground, themes: Theme[]) => (slide: Slide): Slide => ({
  ...(slide.themeId ? detachTheme(slide, themes) : slide),
  background
})

// Label bar text + its color group ("ĐK" → chorus, "Câu 2" → verse). Empty = no label.
export const withLabel = (label: string) => (slide: Slide): Slide => {
  const text = label.trim()
  return text ? { ...slide, label: text, sectionType: sectionTypeOf(text) } : { ...slide, label: undefined }
}

// Slide ids in grid order, for ⇧-click ranges and ⌘A.
export const slideIds = (slides: Slide[]) => slides.map((s) => s.id)

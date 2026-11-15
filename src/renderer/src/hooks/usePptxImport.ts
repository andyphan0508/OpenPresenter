import { useState } from 'react'
import { mediaUrl } from '../api/media'
import { openPptx } from '../api/pptx'
import { itemsToSongMarkdown, slidesToText, textToItems } from '../helpers/pptxSlides'
import { useStore } from '../store'

export interface PptxPreview {
  name: string
  notes: string[] // one per slide that has notes
  images: string[] // absolute paths, deduped
}

// Pick a .pptx → editable text; then add it to the service or save it as a library song.
export function usePptxImport() {
  const [preview, setPreview] = useState<PptxPreview | null>(null)
  const [text, setText] = useState('')
  const [useBackground, setUseBackground] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const pick = async () => {
    setBusy(true)
    setError('')
    try {
      const res = await openPptx()
      if (!res) return
      if (!res.ok) return setError(res.error)
      setPreview({
        name: res.name,
        notes: res.slides.map((s) => s.notes).filter(Boolean),
        // Office decks also embed EMF/WMF/TIFF, which can't be shown (or served by the media protocol).
        images: [...new Set(res.slides.flatMap((s) => s.images))].filter((p) => /\.(jpe?g|png|gif|webp)$/i.test(p))
      })
      setText(slidesToText(res.slides))
      setUseBackground(false)
    } finally {
      setBusy(false)
    }
  }

  const addToService = () => {
    const { currentPresentationId, settings, addSlideGroup, updateSlide } = useStore.getState()
    const items = textToItems(text)
    if (!preview || !currentPresentationId || !items.length) return false
    addSlideGroup(currentPresentationId, preview.name, 'text', items, settings.songThemeId)
    if (useBackground && preview.images[0]) {
      const slides = useStore.getState().presentations.find((p) => p.id === currentPresentationId)?.slides ?? []
      const background = { type: 'image' as const, url: mediaUrl(preview.images[0]), fit: 'cover' as const }
      for (const s of slides.slice(-items.length)) updateSlide(currentPresentationId, s.id, { background })
    }
    return true
  }

  const saveAsSong = () => {
    const items = textToItems(text)
    if (!preview || !items.length) return false
    const { importSongMarkdown, selectSong } = useStore.getState()
    selectSong(importSongMarkdown(itemsToSongMarkdown(preview.name, items)))
    return true
  }

  return { preview, text, setText, useBackground, setUseBackground, error, busy, pick, addToService, saveAsSong }
}

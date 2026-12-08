import { useEffect, useMemo, useState } from 'react'
import { DEFAULT_SPLIT, defaultTitle, slidesToSongMarkdown, splitClipboardText, type SplitOptions } from '../helpers/clipboardImport'
import { songFieldsFromMarkdown } from '../helpers/songFactory'
import { songItems } from '../helpers/slideFactory'
import { t } from '../i18n'
import { useStore } from '../store'
import { commitStep } from '../store/history'

// State of the "text from clipboard" dialog: pasted text → options → slide preview → library song and/or service item.
export function useClipboardImport(onDone: () => void) {
  const [text, setText] = useState('')
  const [titleEdit, setTitleEdit] = useState<string | null>(null) // null = follow the first line
  const [split, setSplit] = useState<SplitOptions>(DEFAULT_SPLIT)
  const [themeId, setThemeId] = useState(() => useStore.getState().settings.songThemeId)
  const [toLibrary, setToLibrary] = useState(true)
  const [toService, setToService] = useState(false)
  const [clipboardFailed, setClipboardFailed] = useState(false)
  const hasService = useStore((s) => s.presentations.some((p) => p.id === s.currentPresentationId))

  useEffect(() => {
    navigator.clipboard.readText().then(setText, () => setClipboardFailed(true))
  }, [])

  const slides = useMemo(() => splitClipboardText(text, split), [text, split])
  const title = titleEdit ?? defaultTitle(text)
  const service = toService && hasService
  const canImport = slides.length > 0 && (toLibrary || service)

  const run = () => {
    if (!canImport) return
    const st = useStore.getState()
    const markdown = slidesToSongMarkdown(title, slides)
    const presId = service ? st.currentPresentationId : null
    if (toLibrary) {
      st.selectSong(st.importSongMarkdown(markdown))
      st.setLeftTab('library')
    }
    if (presId) {
      const fields = songFieldsFromMarkdown(markdown)
      commitStep()
      st.addSlideGroup(presId, fields.title, 'song', songItems(fields), themeId)
    }
    st.showToast(presId ? t('Đã nhập {n} slide vào chương trình', { n: slides.length }) : t('Đã nhập {n} slide', { n: slides.length }))
    onDone()
  }

  return {
    text, setText, title, setTitle: setTitleEdit, split, setSplit: (p: Partial<SplitOptions>) => setSplit((s) => ({ ...s, ...p })),
    themeId, setThemeId, toLibrary, setToLibrary, toService: service, setToService, hasService, clipboardFailed, slides, canImport, run
  }
}

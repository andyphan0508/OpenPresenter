import { useEffect, useRef } from 'react'
import type { DisplayKind } from '../api/display'
import { onMenuAction, setMenuState } from '../api/menu'
import { newService, newSong } from '../helpers/newItems'
import { setSimpleMode, SIMPLE_HIDDEN_BINS } from '../helpers/simpleMode'
import { useStore } from '../store'
import { runLogo, runShowCommand } from '../store/commands'
import type { BottomBin } from '../store/slices/uiSlice'
import type { ClearTarget } from '../types'
import { useSongImport } from './useSongImport'

const TILE_STEP = 40
const TILE_MIN = 140
const TILE_MAX = 360

// Native menu (main/menu.ts) → store actions, and the menu's checkbox state ← store.
export function useMenuActions(toggleDisplay: (kind: DisplayKind) => void): void {
  const { importOpenLyrics } = useSongImport()
  const importRef = useRef(importOpenLyrics) // fresh closure, stable subscription
  importRef.current = importOpenLyrics
  const simpleMode = useStore((s) => s.settings.simpleMode)
  const dark = useStore((s) => s.colorScheme === 'dark')
  const bin = useStore((s) => s.bottomBin)

  const language = useStore((s) => s.settings.language)

  useEffect(() => setMenuState({ simpleMode, dark, bin, language }), [simpleMode, dark, bin, language])

  useEffect(() => {
    const resizeTiles = (delta: number) => {
      const { settings, updateSettings } = useStore.getState()
      updateSettings({ gridSize: Math.min(TILE_MAX, Math.max(TILE_MIN, settings.gridSize + delta)) })
    }
    return onMenuAction((id) => {
      const st = useStore.getState()
      if (id.startsWith('clear:')) return runShowCommand({ type: 'clear', what: id.slice(6) as ClearTarget })
      if (id.startsWith('bin:')) {
        const b = id.slice(4) as BottomBin
        return st.settings.simpleMode && SIMPLE_HIDDEN_BINS.includes(b) ? undefined : st.toggleBottomBin(b)
      }
      switch (id) {
        case 'settings': return st.openDialog('settings')
        case 'remote': case 'midi': case 'blackmagic': case 'performance': return st.openDialog(id)
        case 'shortcuts': return st.openDialog('shortcuts')
        case 'find-replace': return st.openDialog('findReplace')
        case 'import-pptx': return st.openDialog('pptx')
        case 'import-clipboard': return st.openDialog('clipboard')
        case 'song-repo': return st.openDialog('songRepo')
        case 'import-openlyrics': return void importRef.current().then((n) => n && useStore.getState().setLeftTab('library'))
        case 'new-service': return newService()
        case 'new-song': return newSong()
        case 'toggle-simple': return setSimpleMode(!st.settings.simpleMode)
        case 'toggle-scheme': return st.toggleColorScheme()
        case 'tile-bigger': return resizeTiles(TILE_STEP)
        case 'tile-smaller': return resizeTiles(-TILE_STEP)
        case 'prev': case 'next': return runShowCommand({ type: id })
        case 'logo': return runLogo()
        case 'toggle-output': return toggleDisplay('output')
        case 'toggle-stage': return toggleDisplay('stage')
      }
    })
  }, [toggleDisplay])
}

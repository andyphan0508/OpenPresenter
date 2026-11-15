import { useEffect } from 'react'
import { useStore } from '../store'

// Pro6 layout shows the library and the playlist at once; the center follows whichever was used last.
// Only item picks count (not clicks on a search box or import menu): a song → its lyrics view,
// a service item / slide change (incl. going live with the arrows) → the slide grid.
export function usePro6Focus(): void {
  useEffect(
    () =>
      useStore.subscribe((s, p) => {
        if (s.selectedSongId && s.selectedSongId !== p.selectedSongId && s.leftTab !== 'library') {
          useStore.setState({ leftTab: 'library' })
        } else if (
          (s.currentSlideId !== p.currentSlideId || s.currentPresentationId !== p.currentPresentationId) &&
          s.leftTab !== 'service'
        ) {
          // Unselect the song too, so clicking that same song again switches back to it.
          useStore.setState({ leftTab: 'service', selectedSongId: null })
        }
      }),
    []
  )
}

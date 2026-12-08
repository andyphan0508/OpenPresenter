import { mediaBackground } from '../../api/media'
import { withBackground } from '../../helpers/bulkEdit'
import { withCue } from '../../helpers/cues'
import { useStore } from '../../store'
import { commitStep } from '../../store/history'
import type { MediaItem, SlideBackground } from '../../types'
import { t } from '../../i18n'

// Background change from the menu / a media drop. The live slide is never touched — the audience screen
// must not change from here: a media cue is added instead (applies the next time it goes live).
export function applyBackground(presId: string, ids: string[], bg: SlideBackground, media?: MediaItem): void {
  const { liveSlideId, themes, updateSlides, showToast } = useStore.getState()
  const rest = ids.filter((id) => id !== liveSlideId)
  const skipLive = rest.length < ids.length
  commitStep()
  if (rest.length) updateSlides(presId, rest, withBackground(bg, themes))
  if (skipLive && media) updateSlides(presId, [liveSlideId!], withCue({ type: 'media', mediaId: media.id }))
  showToast(skipLive ? t('Slide đang chiếu — nền sẽ đổi ở lần chiếu sau') : t('Đã đổi nền cho {n} slide', { n: ids.length }), true)
}

export const applyMediaBackground = (presId: string, ids: string[], item: MediaItem) => applyBackground(presId, ids, mediaBackground(item), item)

// Audio dropped on a tile / selection: add the cue only (background untouched; plays the next time it goes live).
export function applyAudioCue(presId: string, ids: string[], item: MediaItem): void {
  const { updateSlides, showToast } = useStore.getState()
  commitStep()
  updateSlides(presId, ids, withCue({ type: 'audio', mediaId: item.id }))
  showToast(t('Đã thêm cue âm thanh'), true)
}

import { ArrowCounterClockwise, Flag, Gauge, Image, ListPlus, MusicNotes, PencilSimple, Plus, Repeat, Star, Stop, Trash } from '@phosphor-icons/react'
import { COLOR_TAGS } from '../../constants/colorTags'
import { isOptimizing, optimizeMedia, restoreOriginal } from '../../hooks/videoOptimizer'
import { mediaLoops } from '../../helpers/liveVideo'
import { canOptimize, isHeavy } from '../../helpers/videoPerf'
import { t } from '../../i18n'
import { useStore } from '../../store'
import { commitStep } from '../../store/history'
import type { MediaItem } from '../../types'
import type { MenuItems } from '../ui/ContextMenu'

// Right-click menu of a media item. `rename` starts the inline rename in the tile.
export function mediaMenu(m: MediaItem, rename: () => void): MenuItems {
  const s = useStore.getState()
  const audio = m.type === 'audio'
  const live = audio ? s.liveAudioId === m.id : s.liveMediaId === m.id
  const isLogo = s.settings.logoMediaId === m.id
  const names = s.settings.colorTagNames
  const patch = (p: Partial<MediaItem>) => {
    commitStep()
    s.updateMedia(m.id, p)
  }
  const newSlide = () => {
    const presId = s.currentPresentationId
    if (!presId) return s.showToast(t('Mở hoặc tạo một buổi nhóm trước'))
    commitStep()
    s.insertMediaSlide(presId, m, null) // end of the service: never splits an item
    s.showToast(t('Đã tạo slide từ “{name}”', { name: m.name }), true)
  }
  const tagMenu = {
    label: t('Thẻ màu'),
    submenu: [
      { label: t('Không có'), checked: !m.tag, onSelect: () => patch({ tag: undefined }) },
      ...COLOR_TAGS.map((c) => ({ label: names[c.id] ?? t(c.name), color: c.color, checked: m.tag === c.id, onSelect: () => patch({ tag: c.id }) }))
    ]
  }
  const remove = {
    label: t('Xóa'),
    icon: <Trash size={14} />,
    danger: true,
    onSelect: () => {
      commitStep()
      s.removeMedia(m.id)
      s.showToast(t('Đã xóa “{name}”', { name: m.name }), true)
    }
  }
  const addToPlaylist = (id: string | null) => {
    commitStep()
    const to = id ?? s.createAudioPlaylist()
    s.addToAudioPlaylist(to, [m.id])
    s.showToast(t('Đã thêm “{name}” vào {list}', { name: m.name, list: useStore.getState().audioPlaylists.find((p) => p.id === to)?.name ?? '' }), true)
  }
  if (audio) {
    return [
      { label: live ? t('Dừng') : t('Phát'), icon: live ? <Stop size={14} /> : <MusicNotes size={14} />, onSelect: () => s.setLiveAudio(live ? null : m.id) },
      { label: t('Tạo slide mới từ âm thanh này'), icon: <Plus size={14} />, onSelect: newSlide },
      {
        label: t('Thêm vào playlist'),
        icon: <ListPlus size={14} />,
        submenu: [...s.audioPlaylists.map((p) => ({ label: p.name, onSelect: () => addToPlaylist(p.id) })), s.audioPlaylists.length ? ('separator' as const) : null, { label: t('Playlist mới…'), onSelect: () => addToPlaylist(null) }]
      },
      'separator',
      { label: t('Lặp lại'), icon: <Repeat size={14} />, checked: m.loop === true, onSelect: () => patch({ loop: m.loop !== true }) },
      tagMenu,
      { label: t('Đổi tên…'), icon: <PencilSimple size={14} />, onSelect: rename },
      'separator',
      remove
    ]
  }
  return [
    { label: live ? t('Bỏ khỏi màn hình') : t('Chiếu làm nền'), icon: <Image size={14} />, onSelect: () => s.setLiveMedia(live ? null : m.id) },
    { label: t('Tạo slide mới từ media này'), icon: <Plus size={14} />, onSelect: newSlide },
    'separator',
    tagMenu,
    {
      label: t('Vai trò'),
      icon: <Flag size={14} />,
      submenu: [
        { label: t('Nền'), checked: (m.role ?? 'background') === 'background', onSelect: () => patch({ role: 'background' }) },
        { label: t('Tiền cảnh'), checked: m.role === 'foreground', onSelect: () => patch({ role: 'foreground' }) }
      ]
    },
    m.type === 'video' && { label: t('Lặp lại'), icon: <Repeat size={14} />, checked: mediaLoops(m), onSelect: () => patch({ loop: !mediaLoops(m) }) },
    canOptimize(m) && {
      label: isOptimizing(m.id) ? t('Đang tối ưu…') : isHeavy(m) ? t('Tối ưu cho máy yếu (H.264 1080p)…') : t('Giảm xuống 1080p…'),
      icon: <Gauge size={14} />,
      disabled: isOptimizing(m.id),
      onSelect: () => {
        optimizeMedia([m.id])
        s.showToast(t('Bắt đầu tối ưu “{name}” — chạy nền, mất khoảng bằng thời lượng video', { name: m.name }))
      }
    },
    !!m.originalPath && { label: t('Khôi phục bản gốc'), icon: <ArrowCounterClockwise size={14} />, onSelect: () => restoreOriginal(m.id) },
    { label: t('Đặt làm Logo (F6)'), icon: <Star size={14} />, checked: isLogo, onSelect: () => s.updateSettings({ logoMediaId: isLogo ? '' : m.id }) },
    { label: t('Đổi tên…'), icon: <PencilSimple size={14} />, onSelect: rename },
    'separator',
    remove
  ]
}

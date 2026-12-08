import { ArrowsLeftRight, ClipboardText, Copy, CopySimple, Eye, EyeSlash, Image, Keyboard, Lightning, Palette, PencilSimple, Plus, Stack, PencilSimpleLine, Play, Scissors, Tag, Timer, Trash } from '@phosphor-icons/react'
import { t, tk } from '../../i18n'
import { withLabel, withTheme, withTransition } from '../../helpers/bulkEdit'
import { colorTag, COLOR_TAGS } from '../../constants/colorTags'
import { withCue, withoutCues } from '../../helpers/cues'
import { HOT_KEYS } from '../../helpers/hotKeys'
import { itemOfSlide } from '../../helpers/serviceItems'
import { useStore } from '../../store'
import { deleteSlidesSafely } from '../../store/commands'
import { commitStep } from '../../store/history'
import type { Slide, SlideCue, SlideTransition } from '../../types'
import type { MenuItems } from '../ui/ContextMenu'
import { addStack, addToStack } from './stackActions'
import { applyBackground, applyMediaBackground } from './slideActions'

const TRANSITIONS: { id: SlideTransition; label: string }[] = [
  { id: 'none', label: tk('Cắt') },
  { id: 'fade', label: tk('Mờ dần') },
  { id: 'slide', label: tk('Đẩy') },
  { id: 'zoom', label: tk('Phóng') }
]
const LABELS = ['Câu 1', 'Câu 2', 'Câu 3', 'Câu 4', 'ĐK', 'Cầu nối', 'Kết', 'Intro']
const DURATIONS = [3, 5, 8, 10, 15, 30]
const CLEARS: { what: Extract<SlideCue, { type: 'clear' }>['what']; label: string }[] = [
  { what: 'media', label: tk('Nền') },
  { what: 'props', label: 'Props' },
  { what: 'messages', label: tk('Tin nhắn') },
  { what: 'audio', label: tk('Âm thanh') },
  { what: 'all', label: tk('Tất cả (trừ chữ)') }
]

// Right-click menu of a slide tile. `ids` = the slides it acts on (whole selection, or just the tile).
export function slideMenuItems(presId: string, target: Slide, ids: string[], quickEdit: (focus?: 'label') => void): MenuItems {
  const s = useStore.getState()
  const pres = s.presentations.find((p) => p.id === presId)
  const slides = (pres?.slides ?? []).filter((x) => ids.includes(x.id))
  const n = ids.length
  const single = n === 1
  const all = (pick: (x: Slide) => boolean) => slides.every(pick)

  // One undo step + short confirmation.
  const apply = (fn: (x: Slide) => Slide, what: string) => {
    commitStep()
    s.updateSlides(presId, ids, fn)
    s.showToast(`${what} (${t('{n} slide(s)', { n })})`, true)
  }
  const visual = s.media.filter((m) => m.type !== 'audio') // audio is never a background / media cue
  const sounds = s.media.filter((m) => m.type === 'audio')
  const cue = (c: SlideCue, what: string) => apply(withCue(c), what)

  const disabled = all((x) => !!x.disabled) // all disabled → "Bật"; any enabled → "Tắt"
  const item = itemOfSlide(pres?.slides ?? [], target.id)
  const groupIds = target.label ? (item?.slides ?? []).filter((x) => x.label === target.label).map((x) => x.id) : []

  return [
    { label: t('Chiếu'), icon: <Play size={14} />, disabled: !!target.disabled, onSelect: () => s.goLive(target.id) },
    { label: t('Sửa nhanh…'), icon: <PencilSimpleLine size={14} />, disabled: !single, onSelect: () => quickEdit() },
    { label: t('Mở trong Soạn thảo'), icon: <PencilSimple size={14} />, disabled: !single, onSelect: () => (s.setCurrentSlide(target.id), s.setMode('edit')) },
    'separator',
    {
      label: disabled ? t('Bật slide') : t('Tắt slide'),
      icon: disabled ? <Eye size={14} /> : <EyeSlash size={14} />,
      onSelect: () => apply((x) => ({ ...x, disabled: disabled ? undefined : true }), disabled ? t('Đã bật slide') : t('Đã tắt slide'))
    },
    {
      label: t('Chuyển cảnh'),
      icon: <ArrowsLeftRight size={14} />,
      submenu: TRANSITIONS.map((tr) => ({ label: t(tr.label), checked: all((x) => x.transition === tr.id), onSelect: () => apply(withTransition(tr.id), t('Đã đổi chuyển cảnh')) }))
    },
    {
      label: 'Theme',
      icon: <Palette size={14} />,
      submenu: [
        { label: t('Không theme'), onSelect: () => apply(withTheme(null, s.themes), t('Đã bỏ theme')) },
        ...s.themes.map((th) => ({ label: th.name, checked: all((x) => x.themeId === th.id), onSelect: () => apply(withTheme(th.id, s.themes), t('Đã áp theme')) }))
      ]
    },
    single && {
      label: t('Phím tắt'),
      icon: <Keyboard size={14} />,
      submenu: [
        { label: t('Không có'), checked: !target.hotKey, onSelect: () => setHotKey(presId, target.id, undefined) },
        ...HOT_KEYS.map((k) => ({ label: k.toUpperCase(), checked: target.hotKey === k, onSelect: () => setHotKey(presId, target.id, k) }))
      ]
    },
    {
      label: t('Tự chuyển sau'),
      icon: <Timer size={14} />,
      submenu: [
        { label: t('Tắt'), checked: all((x) => !x.duration), onSelect: () => apply((x) => ({ ...x, duration: 0 }), t('Đã tắt tự chuyển')) },
        ...DURATIONS.map((d) => ({ label: t('{d} giây', { d }), checked: all((x) => x.duration === d), onSelect: () => apply((x) => ({ ...x, duration: d }), t('Đã đặt tự chuyển {d}s', { d })) }))
      ]
    },
    {
      label: t('Thêm cue'),
      icon: <Lightning size={14} />,
      submenu: [
        { label: t('Xóa lớp'), submenu: CLEARS.map((c) => ({ label: t(c.label), onSelect: () => cue({ type: 'clear', what: c.what }, t('Đã thêm cue xóa {what}', { what: t(c.label) })) })) },
        {
          label: 'Media',
          disabled: !visual.length,
          submenu: visual.map((m) => ({ label: m.name, color: colorTag(m.tag)?.color, onSelect: () => cue({ type: 'media', mediaId: m.id }, t('Đã thêm cue media')) }))
        },
        {
          label: t('Phát âm thanh'),
          disabled: !sounds.length,
          submenu: sounds.map((m) => ({ label: m.name, color: colorTag(m.tag)?.color, onSelect: () => cue({ type: 'audio', mediaId: m.id }, t('Đã thêm cue âm thanh')) }))
        },
        {
          label: t('Bắt đầu hẹn giờ'),
          disabled: !s.timers.length,
          submenu: s.timers.map((tm) => ({ label: tm.name, onSelect: () => cue({ type: 'timer', timerId: tm.id }, t('Đã thêm cue hẹn giờ')) }))
        },
        {
          label: t('Hiện tin nhắn'),
          disabled: !s.messages.length,
          submenu: s.messages.map((m) => ({ label: m.text.slice(0, 40) || t('(trống)'), onSelect: () => cue({ type: 'message', messageId: m.id }, t('Đã thêm cue tin nhắn')) }))
        },
        'separator',
        { label: t('Xóa mọi cue'), disabled: all((x) => !x.cues?.length), onSelect: () => apply(withoutCues, t('Đã xóa mọi cue')) }
      ]
    },
    {
      label: t('Nền'),
      icon: <Image size={14} />,
      submenu: [
        // Own video backgrounds only (a theme's video loops per theme, from the transport under the preview).
        slides.length > 0 && slides.every((x) => !x.themeId && x.background.type === 'video') && {
          label: t('Lặp lại video'),
          checked: all((x) => x.background.type === 'video' && x.background.loop),
          onSelect: () => {
            const loop = !all((x) => x.background.type === 'video' && x.background.loop)
            apply((x) => (x.background.type === 'video' ? { ...x, background: { ...x.background, loop } } : x), loop ? t('Đã bật lặp video') : t('Đã tắt lặp video'))
          }
        },
        { label: t('Màu đen'), onSelect: () => applyBackground(presId, ids, { type: 'color', value: '#000000' }) },
        { label: t('Màu trắng'), onSelect: () => applyBackground(presId, ids, { type: 'color', value: '#ffffff' }) },
        ...(visual.length ? ['separator' as const] : []),
        ...visual.map((m) => ({ label: m.name, color: colorTag(m.tag)?.color, onSelect: () => applyMediaBackground(presId, ids, m) }))
      ]
    },
    {
      label: t('Nhãn'),
      icon: <Tag size={14} />,
      submenu: [
        ...LABELS.map((l) => ({ label: l, checked: all((x) => x.label === l), onSelect: () => apply(withLabel(l), t('Đã đặt nhãn "{l}"', { l })) })),
        { label: t('Không nhãn'), onSelect: () => apply(withLabel(''), t('Đã bỏ nhãn')) },
        { label: t('Tùy chỉnh…'), disabled: !single, onSelect: () => quickEdit('label') }
      ]
    },
    {
      label: t('Màu slide'),
      icon: <Palette size={14} />,
      submenu: [
        { label: t('Mặc định'), onSelect: () => apply((x) => ({ ...x, color: undefined }), t('Đã đặt màu mặc định')) },
        ...COLOR_TAGS.map((c) => ({ label: c.name, color: c.color, checked: all((x) => x.color === c.color), onSelect: () => apply((x) => ({ ...x, color: c.color }), t('Đã đổi màu')) }))
      ]
    },
    {
      label: t('Màu nhóm'),
      icon: <Palette size={14} />,
      disabled: !groupIds.length,
      submenu: [
        { label: t('Mặc định'), onSelect: () => group(presId, groupIds, undefined) },
        ...COLOR_TAGS.map((c) => ({ label: c.name, color: c.color, onSelect: () => group(presId, groupIds, c.color) }))
      ]
    },
    'separator',
    { label: t('Thêm slide sau slide này'), icon: <Plus size={14} />, disabled: !item, onSelect: () => item && addToStack(presId, item.key, target.id) },
    { label: t('Thêm stack mới sau stack này'), icon: <Stack size={14} />, disabled: !item, onSelect: () => item && addStack(presId, item.key) },
    'separator',
    { label: t('Cắt'), icon: <Scissors size={14} />, hint: '⌘X', onSelect: () => (s.copySlides(slides), deleteSlidesSafely(presId, ids)) },
    { label: t('Sao chép'), icon: <Copy size={14} />, hint: '⌘C', onSelect: () => (s.copySlides(slides), s.showToast(t('Đã sao chép {n} slide', { n }))) },
    {
      label: t('Dán sau slide này'),
      icon: <ClipboardText size={14} />,
      hint: '⌘V',
      disabled: !s.clipboard.length,
      onSelect: () => (commitStep(), s.pasteSlides(presId, s.clipboard, target.id), s.showToast(t('Đã dán {n} slide', { n: s.clipboard.length }), true))
    },
    { label: t('Nhân bản'), icon: <CopySimple size={14} />, onSelect: () => (commitStep(), ids.forEach((id) => s.duplicateSlide(presId, id)), s.showToast(t('Đã nhân bản {n} slide', { n }), true)) },
    { label: t('Xóa'), icon: <Trash size={14} />, danger: true, hint: '⌫', onSelect: () => deleteSlidesSafely(presId, ids) }
  ]
}

function setHotKey(presId: string, id: string, key: string | undefined) {
  commitStep()
  useStore.getState().setSlideHotKey(presId, id, key)
}

function group(presId: string, ids: string[], color: string | undefined) {
  const s = useStore.getState()
  commitStep()
  s.updateSlides(presId, ids, (x) => ({ ...x, color }))
  s.showToast(t('Đã đổi màu nhóm ({n} slide)', { n: ids.length }), true)
}

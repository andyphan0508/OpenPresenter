import { Copy, Eye, EyeSlash, Hash, PencilSimple, Trash } from '@phosphor-icons/react'
import { COLOR_TAGS } from '../../constants/colorTags'
import { itemOfSlide, serviceItems, type ServiceItem } from '../../helpers/serviceItems'
import { useStore } from '../../store'
import { commitStep } from '../../store/history'
import type { MenuItems } from '../ui/ContextMenu'

interface Ctx {
  isLive: boolean
  title: string
  go: () => void
  rename: () => void
}

// Right-click menu of a service item. Everything that edits starts a new undo step first.
export function itemMenu(presId: string, item: ServiceItem, { isLive, title, go, rename }: Ctx): MenuItems {
  const s = useStore.getState()
  const ids = item.slides.map((x) => x.id)
  const group = item.group
  const allOff = item.slides.every((x) => x.disabled)
  const sameColor = (c?: string) => item.slides.every((x) => x.color === c)

  const duplicate = () => {
    const all = serviceItems(s.presentations.find((p) => p.id === presId)?.slides ?? [])
    const next = all[all.findIndex((i) => i.key === item.key) + 1]?.key ?? null // the copy goes right after the original
    commitStep()
    const copied = s.pasteSlides(presId, item.slides, null)
    const after = useStore.getState().presentations.find((p) => p.id === presId)?.slides ?? []
    const key = itemOfSlide(after, copied[0])?.key
    if (key) useStore.getState().moveItemTo(presId, key, next)
    s.showToast(`Đã nhân bản “${title}”`, true)
  }

  return [
    { label: 'Đi tới', onSelect: go },
    group && { label: 'Đổi tên mục…', icon: <PencilSimple size={14} />, onSelect: rename },
    { label: 'Nhân bản mục', icon: <Copy size={14} />, onSelect: duplicate },
    { label: 'Gán phím theo nhãn', icon: <Hash size={14} />, onSelect: () => {
      commitStep()
      const n = s.labelItemHotKeys(presId, item.key)
      s.showToast(n ? `Đã gán ${n} phím tắt` : 'Không có nhãn nào để gán phím')
    } },
    group && {
      label: 'Theme',
      submenu: s.themes.map((t) => ({
        label: t.name,
        checked: item.slides.every((x) => x.themeId === t.id),
        onSelect: () => {
          commitStep()
          s.setGroupTheme(presId, group.id, t.id)
        }
      }))
    },
    {
      label: 'Màu',
      submenu: [
        { label: 'Mặc định', checked: sameColor(undefined), onSelect: () => paint(undefined) },
        ...COLOR_TAGS.map((t) => ({ label: t.name, color: t.color, checked: sameColor(t.color), onSelect: () => paint(t.color) }))
      ]
    },
    { label: allOff ? 'Bật cả mục' : 'Tắt cả mục', icon: allOff ? <Eye size={14} /> : <EyeSlash size={14} />, disabled: isLive && !allOff, onSelect: () => {
      commitStep()
      s.updateSlides(presId, ids, (x) => ({ ...x, disabled: !allOff || undefined }))
    } },
    'separator',
    {
      label: isLive ? 'Đang chiếu — F1 trước' : 'Bỏ khỏi chương trình',
      icon: <Trash size={14} />,
      danger: true,
      disabled: isLive,
      onSelect: () => {
        commitStep()
        s.deleteGroup(presId, item.key)
        s.showToast(`Đã bỏ “${title}” khỏi chương trình`, true)
      }
    }
  ]

  function paint(color: string | undefined) {
    commitStep()
    s.updateSlides(presId, ids, (x) => ({ ...x, color }))
  }
}

import { ChatText, ClipboardText, FilePpt, Palette, Plus, Scan, Stack, Timer, CloudArrowDown } from '@phosphor-icons/react'
import { t } from '../../i18n'
import { useStore } from '../../store'
import { Menu } from '../ui/Menu'
import { ToolButton } from './ToolButton'

// "Thêm ▾": the rarer tools.
export function AddMenu({ onThemeEditor }: { onThemeEditor: () => void }) {
  const { openDialog, setRightTab, toggleBottomBin } = useStore.getState()
  return (
    <Menu
      trigger={(toggle) => <ToolButton label="Thêm" caret icon={<Plus size={20} />} onClick={toggle} aria-haspopup="menu" />}
      items={[
        { label: 'Trình soạn Theme…', icon: <Palette size={14} />, onSelect: onThemeEditor },
        { label: 'Thư viện Themes', icon: <Palette size={14} />, onSelect: () => toggleBottomBin('themes') },
        { label: 'Props', icon: <Stack size={14} />, onSelect: () => setRightTab('props') },
        { label: 'Hẹn giờ', icon: <Timer size={14} />, onSelect: () => setRightTab('timers') },
        { label: 'Tin nhắn', icon: <ChatText size={14} />, onSelect: () => setRightTab('messages') },
        { label: 'Đọc chữ từ ảnh (OCR)', icon: <Scan size={14} />, onSelect: () => toggleBottomBin('ocr') },
        { label: 'Nhập PowerPoint…', icon: <FilePpt size={14} />, onSelect: () => openDialog('pptx') },
        { label: t('Nhập văn bản từ clipboard…'), icon: <ClipboardText size={14} />, onSelect: () => openDialog('clipboard') },
        { label: 'Kho bài hát (nhập / xuất)…', icon: <CloudArrowDown size={14} />, onSelect: () => openDialog('songRepo') }
      ]}
    />
  )
}

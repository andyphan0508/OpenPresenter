import { ArrowsClockwise, Broadcast, DeviceMobile, Gauge, GearSix, MonitorPlay, Palette, PianoKeys } from '@phosphor-icons/react'
import type { ReactNode } from 'react'
import type { SettingsSection } from '../../helpers/settingsSections'
import { t } from '../../i18n'

export interface SectionMeta {
  id: SettingsSection
  label: string // short, sidebar
  hint: string // one line under the page title
  icon: ReactNode
  fill?: boolean // content manages its own scrolling / padding (theme manager)
}

// Built per render so labels follow the current language.
export const sectionMeta = (): SectionMeta[] => [
  { id: 'general', label: t('Chung'), hint: t('Ngôn ngữ, giao diện và cách vận hành.'), icon: <GearSix size={20} /> },
  { id: 'display', label: t('Màn hình'), hint: t('Màn hình khán phòng, đồng hồ và logo.'), icon: <MonitorPlay size={20} /> },
  { id: 'themes', label: t('Themes'), hint: t('Quản lý theme và chọn theme mặc định cho bài hát, Kinh Thánh.'), icon: <Palette size={20} />, fill: true },
  { id: 'blackmagic', label: t('Blackmagic'), hint: t('Xuất hình qua Blackmagic DeckLink và livestream.'), icon: <Broadcast size={20} /> },
  { id: 'remote', label: t('Điều khiển từ xa'), hint: t('Điều khiển bằng điện thoại hoặc máy tính bảng trong cùng mạng.'), icon: <DeviceMobile size={20} /> },
  { id: 'midi', label: t('MIDI'), hint: t('Gán nút bấm MIDI cho các lệnh trình chiếu.'), icon: <PianoKeys size={20} /> },
  { id: 'performance', label: t('Hiệu năng'), hint: t('Tăng tốc phần cứng và tối ưu video cho máy yếu.'), icon: <Gauge size={20} /> },
  { id: 'updates', label: t('Cập nhật'), hint: t('Kiểm tra và cài phiên bản mới.'), icon: <ArrowsClockwise size={20} /> }
]

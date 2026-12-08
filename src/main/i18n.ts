// Main-process strings (menus, native dialogs). Source = Vietnamese; English from EN, falling back to the source.
export type Language = 'vi' | 'en'

let lang: Language = 'vi'
export const setMainLanguage = (l: Language): void => void (lang = l)

export function tm(vi: string, vars?: Record<string, string | number>): string {
  const s = lang === 'en' ? (EN[vi] ?? vi) : vi
  return vars ? s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : s
}

const EN: Record<string, string> = {
  'Kiểm tra cập nhật…': 'Check for Updates…',
  'Cài đặt…': 'Settings…',
  'Giới thiệu {app}': 'About {app}',
  'Dịch vụ': 'Services',
  'Ẩn {app}': 'Hide {app}',
  'Ẩn các ứng dụng khác': 'Hide Others',
  'Hiện tất cả': 'Show All',
  'Thoát {app}': 'Quit {app}',
  'Thoát': 'Exit',
  'Tệp': 'File',
  'Chương trình mới': 'New Service',
  'Bài hát mới': 'New Song',
  'Nhập văn bản từ clipboard…': 'Import Text from Clipboard…',
  'Nhập PowerPoint…': 'Import PowerPoint…',
  'Nhập OpenLyrics…': 'Import OpenLyrics…',
  'Kho bài hát — nhập / xuất…': 'Song Repository — Import / Export…',
  'Đóng cửa sổ': 'Close Window',
  'Sửa': 'Edit',
  'Hoàn tác': 'Undo',
  'Làm lại': 'Redo',
  'Cắt': 'Cut',
  'Sao chép': 'Copy',
  'Dán': 'Paste',
  'Chọn tất cả': 'Select All',
  'Tìm & thay thế… (⇧⌘F)': 'Find & Replace… (⇧⌘F)',
  'Tìm & thay thế… (Ctrl+F)': 'Find & Replace… (Ctrl+F)',
  'Xem': 'View',
  'Chế độ đơn giản': 'Simple Mode',
  'Giao diện sáng': 'Light Appearance',
  'Giao diện tối': 'Dark Appearance',
  'Kinh Thánh': 'Bible',
  'OCR — đọc chữ từ ảnh': 'OCR — Text from Image',
  'Phóng to ô slide': 'Larger Slide Tiles',
  'Thu nhỏ ô slide': 'Smaller Slide Tiles',
  'Phím tắt…': 'Keyboard Shortcuts…',
  'Phím tắt': 'Keyboard Shortcuts',
  'Tải lại': 'Reload',
  'Tải lại (bỏ cache)': 'Force Reload',
  'Công cụ nhà phát triển': 'Developer Tools',
  'Toàn màn hình': 'Full Screen',
  'Trình chiếu': 'Present',
  'Slide trước (←)': 'Previous Slide (←)',
  'Slide tiếp (→)': 'Next Slide (→)',
  'Xoá hết (F1)': 'Clear All (F1)',
  'Xoá chữ (F2)': 'Clear Text (F2)',
  'Xoá nền (F3)': 'Clear Background (F3)',
  'Xoá props (F4)': 'Clear Props (F4)',
  'Xoá tin nhắn (F5)': 'Clear Messages (F5)',
  'Dừng âm thanh': 'Stop Audio',
  'Bật/tắt màn hình khán phòng': 'Toggle Audience Screen',
  'Bật/tắt màn hình sân khấu': 'Toggle Stage Screen',
  'Công cụ': 'Tools',
  'Điều khiển từ điện thoại…': 'Phone Remote…',
  'Hiệu năng…': 'Performance…',
  'Cửa sổ': 'Window',
  'Trợ giúp': 'Help',
  'Nhật ký phát hành': 'Release Notes',
  'Trang GitHub': 'GitHub Page'
}

import { checkForUpdates } from './services/updateService'
import { app, BrowserWindow, Menu, shell, type BaseWindow, type MenuItemConstructorOptions } from 'electron'
import { getMainWindow } from './windows/mainWindow'

export type EditCommand = 'undo' | 'redo' | 'selectAll'

// What the checkbox / dynamic items reflect; the renderer owns it and reports changes (see menuIpc).
export interface MenuState {
  simpleMode: boolean
  dark: boolean
  bin: string | null // open bottom bin: 'bible' | 'media' | 'themes' | 'ocr'
}

export const DEFAULT_MENU_STATE: MenuState = { simpleMode: false, dark: true, bin: null }

const CHANGELOG_URL = 'https://github.com/andyphan0508/OpenPresenter/blob/main/CHANGELOG.md'
const GITHUB_URL = 'https://github.com/andyphan0508/OpenPresenter'

/**
 * App menu (Vietnamese). Items acting on the UI send `menu-action` to the main window; the renderer maps ids to
 * store actions (useMenuActions). Undo / Redo / Select All keep ⌘Z, ⇧⌘Z and ⌘A and go to the renderer as
 * `edit-command` (see useKeyboardShortcuts), which undoes typing in a field or a document edit.
 *
 * Keys the renderer already handles itself (F1–F6, arrows, ⌘F) are shown in the label, not registered as
 * accelerators: on macOS an accelerator would also fire the menu and double-handle the key.
 */
export function buildAppMenu(state: MenuState = DEFAULT_MENU_STATE): void {
  const isMac = process.platform === 'darwin'
  const edit = (command: EditCommand) => (_: unknown, win?: BaseWindow) => win instanceof BrowserWindow && win.webContents.send('edit-command', command)
  const action = (id: string) => () => getMainWindow()?.webContents.send('menu-action', id)
  // Result shows in the toolbar's Thông báo popover, which the 'check-updates' action opens.
  const checkUpdates: MenuItemConstructorOptions = { label: 'Kiểm tra cập nhật…', click: () => { void checkForUpdates(true); action('check-updates')() } }
  const item = (label: string, id: string, extra: Partial<MenuItemConstructorOptions> = {}): MenuItemConstructorOptions => ({ label, click: action(id), ...extra })
  const sep: MenuItemConstructorOptions = { type: 'separator' }
  const bin = (label: string, id: string, enabled = true): MenuItemConstructorOptions =>
    item(label, `bin:${id}`, { type: 'checkbox', checked: state.bin === id, enabled })

  const settings = item('Cài đặt…', 'settings', { accelerator: 'CmdOrCtrl+,' })

  const template: MenuItemConstructorOptions[] = [
    ...(isMac
      ? [
          {
            label: app.name,
            submenu: [
              { role: 'about', label: `Giới thiệu ${app.name}` },
              checkUpdates,
              sep,
              settings,
              sep,
              { role: 'services', label: 'Dịch vụ' },
              sep,
              { role: 'hide', label: `Ẩn ${app.name}` },
              { role: 'hideOthers', label: 'Ẩn các ứng dụng khác' },
              { role: 'unhide', label: 'Hiện tất cả' },
              sep,
              { role: 'quit', label: `Thoát ${app.name}` }
            ]
          } as MenuItemConstructorOptions
        ]
      : []),
    {
      label: 'Tệp',
      submenu: [
        item('Chương trình mới', 'new-service', { accelerator: 'CmdOrCtrl+N' }),
        item('Bài hát mới', 'new-song', { accelerator: 'Shift+CmdOrCtrl+N' }),
        sep,
        item('Nhập PowerPoint…', 'import-pptx'),
        item('Nhập OpenLyrics…', 'import-openlyrics'),
        item('Kho bài hát — nhập / xuất…', 'song-repo'),
        sep,
        ...(isMac ? [{ role: 'close', label: 'Đóng cửa sổ' } as MenuItemConstructorOptions] : [settings, sep, { role: 'quit', label: 'Thoát' } as MenuItemConstructorOptions])
      ]
    },
    {
      label: 'Sửa',
      submenu: [
        { label: 'Hoàn tác', accelerator: 'CmdOrCtrl+Z', click: edit('undo') },
        { label: 'Làm lại', accelerator: isMac ? 'Shift+Cmd+Z' : 'Ctrl+Y', click: edit('redo') },
        sep,
        { role: 'cut', label: 'Cắt' },
        { role: 'copy', label: 'Sao chép' },
        { role: 'paste', label: 'Dán' },
        { label: 'Chọn tất cả', accelerator: 'CmdOrCtrl+A', click: edit('selectAll') },
        sep,
        item(isMac ? 'Tìm & thay thế… (⇧⌘F)' : 'Tìm & thay thế… (Ctrl+F)', 'find-replace')
      ]
    },
    {
      label: 'Xem',
      submenu: [
        item('Chế độ đơn giản', 'toggle-simple', { type: 'checkbox', checked: state.simpleMode }),
        item(state.dark ? 'Giao diện sáng' : 'Giao diện tối', 'toggle-scheme'),
        sep,
        bin('Media', 'media'),
        bin('Kinh Thánh', 'bible', !state.simpleMode),
        bin('Themes', 'themes', !state.simpleMode),
        bin('OCR — đọc chữ từ ảnh', 'ocr', !state.simpleMode),
        sep,
        item('Phóng to ô slide', 'tile-bigger', { accelerator: 'CmdOrCtrl+Plus' }),
        item('Thu nhỏ ô slide', 'tile-smaller', { accelerator: 'CmdOrCtrl+-' }),
        sep,
        item('Phím tắt…', 'shortcuts'),
        sep,
        { role: 'reload', label: 'Tải lại' },
        { role: 'forceReload', label: 'Tải lại (bỏ cache)' },
        { role: 'toggleDevTools', label: 'Công cụ nhà phát triển' },
        sep,
        { role: 'togglefullscreen', label: 'Toàn màn hình' }
      ]
    },
    {
      label: 'Trình chiếu',
      submenu: [
        item('Slide trước (←)', 'prev'),
        item('Slide tiếp (→)', 'next'),
        sep,
        item('Xoá hết (F1)', 'clear:all'),
        item('Xoá chữ (F2)', 'clear:text'),
        item('Xoá nền (F3)', 'clear:media'),
        item('Xoá props (F4)', 'clear:props'),
        item('Xoá tin nhắn (F5)', 'clear:messages'),
        item('Dừng âm thanh', 'clear:audio'),
        item('Logo (F6)', 'logo'),
        sep,
        item('Bật/tắt màn hình khán phòng', 'toggle-output'),
        item('Bật/tắt màn hình sân khấu', 'toggle-stage')
      ]
    },
    {
      label: 'Công cụ',
      submenu: [item('Điều khiển từ điện thoại…', 'remote'), item('MIDI…', 'midi'), item('Blackmagic…', 'blackmagic'), item('Hiệu năng…', 'performance')]
    },
    { role: 'windowMenu', label: 'Cửa sổ' },
    {
      label: 'Trợ giúp',
      role: 'help',
      submenu: [
        item('Phím tắt', 'shortcuts'),
        ...(isMac ? [] : [checkUpdates]),
        { label: 'Nhật ký phát hành', click: () => void shell.openExternal(CHANGELOG_URL) },
        { label: 'Trang GitHub', click: () => void shell.openExternal(GITHUB_URL) }
      ]
    }
  ]
  Menu.setApplicationMenu(Menu.buildFromTemplate(template))
}

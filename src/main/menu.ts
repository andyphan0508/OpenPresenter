import { checkForUpdates } from './services/updateService'
import { app, BrowserWindow, Menu, shell, type BaseWindow, type MenuItemConstructorOptions } from 'electron'
import { setMainLanguage, tm } from './i18n'
import { getMainWindow } from './windows/mainWindow'

export type EditCommand = 'undo' | 'redo' | 'selectAll'

// What the checkbox / dynamic items reflect; the renderer owns it and reports changes (see menuIpc).
export interface MenuState {
  simpleMode: boolean
  dark: boolean
  bin: string | null // open bottom bin: 'bible' | 'media' | 'themes' | 'ocr'
  language: 'vi' | 'en'
}

export const DEFAULT_MENU_STATE: MenuState = { simpleMode: false, dark: true, bin: null, language: 'vi' }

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
  setMainLanguage(state.language ?? 'vi')
  const edit = (command: EditCommand) => (_: unknown, win?: BaseWindow) => win instanceof BrowserWindow && win.webContents.send('edit-command', command)
  const action = (id: string) => () => getMainWindow()?.webContents.send('menu-action', id)
  // Result shows in the toolbar's Thông báo popover, which the 'check-updates' action opens.
  const checkUpdates: MenuItemConstructorOptions = { label: tm('Kiểm tra cập nhật…'), click: () => { void checkForUpdates(true); action('check-updates')() } }
  const item = (label: string, id: string, extra: Partial<MenuItemConstructorOptions> = {}): MenuItemConstructorOptions => ({ label, click: action(id), ...extra })
  const sep: MenuItemConstructorOptions = { type: 'separator' }
  const bin = (label: string, id: string, enabled = true): MenuItemConstructorOptions =>
    item(label, `bin:${id}`, { type: 'checkbox', checked: state.bin === id, enabled })

  const settings = item(tm('Cài đặt…'), 'settings', { accelerator: 'CmdOrCtrl+,' })

  const template: MenuItemConstructorOptions[] = [
    ...(isMac
      ? [
          {
            label: app.name,
            submenu: [
              { role: 'about', label: tm('Giới thiệu {app}', { app: app.name }) },
              checkUpdates,
              sep,
              settings,
              sep,
              { role: 'services', label: tm('Dịch vụ') },
              sep,
              { role: 'hide', label: tm('Ẩn {app}', { app: app.name }) },
              { role: 'hideOthers', label: tm('Ẩn các ứng dụng khác') },
              { role: 'unhide', label: tm('Hiện tất cả') },
              sep,
              { role: 'quit', label: tm('Thoát {app}', { app: app.name }) }
            ]
          } as MenuItemConstructorOptions
        ]
      : []),
    {
      label: tm('Tệp'),
      submenu: [
        item(tm('Chương trình mới'), 'new-service', { accelerator: 'CmdOrCtrl+N' }),
        item(tm('Bài hát mới'), 'new-song', { accelerator: 'Shift+CmdOrCtrl+N' }),
        sep,
        item(tm('Nhập văn bản từ clipboard…'), 'import-clipboard'),
        item(tm('Nhập PowerPoint…'), 'import-pptx'),
        item(tm('Nhập OpenLyrics…'), 'import-openlyrics'),
        item(tm('Kho bài hát — nhập / xuất…'), 'song-repo'),
        sep,
        ...(isMac ? [{ role: 'close', label: tm('Đóng cửa sổ') } as MenuItemConstructorOptions] : [settings, sep, { role: 'quit', label: tm('Thoát') } as MenuItemConstructorOptions])
      ]
    },
    {
      label: tm('Sửa'),
      submenu: [
        { label: tm('Hoàn tác'), accelerator: 'CmdOrCtrl+Z', click: edit('undo') },
        { label: tm('Làm lại'), accelerator: isMac ? 'Shift+Cmd+Z' : 'Ctrl+Y', click: edit('redo') },
        sep,
        { role: 'cut', label: tm('Cắt') },
        { role: 'copy', label: tm('Sao chép') },
        { role: 'paste', label: tm('Dán') },
        { label: tm('Chọn tất cả'), accelerator: 'CmdOrCtrl+A', click: edit('selectAll') },
        sep,
        item(tm(isMac ? 'Tìm & thay thế… (⇧⌘F)' : 'Tìm & thay thế… (Ctrl+F)'), 'find-replace')
      ]
    },
    {
      label: tm('Xem'),
      submenu: [
        item(tm('Chế độ đơn giản'), 'toggle-simple', { type: 'checkbox', checked: state.simpleMode }),
        item(tm(state.dark ? 'Giao diện sáng' : 'Giao diện tối'), 'toggle-scheme'),
        sep,
        bin(tm('Media'), 'media'),
        bin(tm('Kinh Thánh'), 'bible', !state.simpleMode),
        bin(tm('Themes'), 'themes', !state.simpleMode),
        bin(tm('OCR — đọc chữ từ ảnh'), 'ocr', !state.simpleMode),
        sep,
        item(tm('Phóng to ô slide'), 'tile-bigger', { accelerator: 'CmdOrCtrl+Plus' }),
        item(tm('Thu nhỏ ô slide'), 'tile-smaller', { accelerator: 'CmdOrCtrl+-' }),
        sep,
        item(tm('Phím tắt…'), 'shortcuts'),
        sep,
        { role: 'reload', label: tm('Tải lại') },
        { role: 'forceReload', label: tm('Tải lại (bỏ cache)') },
        { role: 'toggleDevTools', label: tm('Công cụ nhà phát triển') },
        sep,
        { role: 'togglefullscreen', label: tm('Toàn màn hình') }
      ]
    },
    {
      label: tm('Trình chiếu'),
      submenu: [
        item(tm('Slide trước (←)'), 'prev'),
        item(tm('Slide tiếp (→)'), 'next'),
        sep,
        item(tm('Xoá hết (F1)'), 'clear:all'),
        item(tm('Xoá chữ (F2)'), 'clear:text'),
        item(tm('Xoá nền (F3)'), 'clear:media'),
        item(tm('Xoá props (F4)'), 'clear:props'),
        item(tm('Xoá tin nhắn (F5)'), 'clear:messages'),
        item(tm('Dừng âm thanh'), 'clear:audio'),
        item(tm('Logo (F6)'), 'logo'),
        sep,
        item(tm('Bật/tắt màn hình khán phòng'), 'toggle-output'),
        item(tm('Bật/tắt màn hình sân khấu'), 'toggle-stage')
      ]
    },
    {
      label: tm('Công cụ'),
      submenu: [item(tm('Điều khiển từ điện thoại…'), 'remote'), item(tm('MIDI…'), 'midi'), item(tm('Blackmagic…'), 'blackmagic'), item(tm('Hiệu năng…'), 'performance')]
    },
    { role: 'windowMenu', label: tm('Cửa sổ') },
    {
      label: tm('Trợ giúp'),
      role: 'help',
      submenu: [
        item(tm('Phím tắt'), 'shortcuts'),
        ...(isMac ? [] : [checkUpdates]),
        { label: tm('Nhật ký phát hành'), click: () => void shell.openExternal(CHANGELOG_URL) },
        { label: tm('Trang GitHub'), click: () => void shell.openExternal(GITHUB_URL) }
      ]
    }
  ]
  Menu.setApplicationMenu(Menu.buildFromTemplate(template))
}

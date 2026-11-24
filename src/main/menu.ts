import { BrowserWindow, Menu, type BaseWindow, type MenuItemConstructorOptions } from 'electron'

export type EditCommand = 'undo' | 'redo' | 'selectAll'

/**
 * App menu. Undo / Redo / Select All own ⌘Z, ⇧⌘Z and ⌘A, so instead of the native roles (text fields only)
 * they go to the focused window's renderer, which undoes typing in a field or a document edit (slides,
 * songs…) — see useEditCommands. Everything else keeps the standard roles.
 */
export function buildAppMenu(): void {
  const isMac = process.platform === 'darwin'
  const edit = (command: EditCommand) => (_: unknown, win?: BaseWindow) => win instanceof BrowserWindow && win.webContents.send('edit-command', command)

  const template: MenuItemConstructorOptions[] = [
    ...(isMac ? [{ role: 'appMenu' as const }] : []),
    { role: 'fileMenu' },
    {
      label: 'Edit',
      submenu: [
        { label: 'Undo', accelerator: 'CmdOrCtrl+Z', click: edit('undo') },
        { label: 'Redo', accelerator: isMac ? 'Shift+Cmd+Z' : 'Ctrl+Y', click: edit('redo') },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { label: 'Select All', accelerator: 'CmdOrCtrl+A', click: edit('selectAll') }
      ]
    },
    { role: 'viewMenu' },
    { role: 'windowMenu' }
  ]
  Menu.setApplicationMenu(Menu.buildFromTemplate(template))
}

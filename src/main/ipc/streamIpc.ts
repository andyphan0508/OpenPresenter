import { app, dialog, ipcMain, shell } from 'electron'
import type { StreamDestId, StreamStartOptions } from '../../preload'
import { getStatus, isStreaming, setKey, startStream, stopStream, streamInfo } from '../services/stream/streamService'
import { getMainWindow } from '../windows/mainWindow'
import { tm } from '../i18n'

export { stopStream }

export function registerStreamIpc(): void {
  ipcMain.handle('stream:info', () => streamInfo())
  ipcMain.handle('stream:status', () => getStatus())
  ipcMain.handle('stream:start', (_e, opts: StreamStartOptions) => startStream(opts))
  ipcMain.handle('stream:stop', () => stopStream())
  ipcMain.handle('stream:set-key', (_e, id: StreamDestId, key: string | null) => {
    setKey(id, typeof key === 'string' ? key : null)
    return streamInfo()
  })
  ipcMain.handle('stream:pick-folder', async () => {
    const win = getMainWindow()
    const opts: Electron.OpenDialogOptions = { properties: ['openDirectory', 'createDirectory'], title: tm('Thư mục lưu video ghi hình') }
    const r = win ? await dialog.showOpenDialog(win, opts) : await dialog.showOpenDialog(opts)
    return r.canceled ? null : r.filePaths[0]
  })
  ipcMain.handle('stream:reveal', (_e, path: string) => typeof path === 'string' && path.endsWith('.mp4') && shell.showItemInFolder(path))

  // Quit while on air: finish the recording (moov) and close the connections first.
  app.on('before-quit', (e) => {
    if (!isStreaming()) return
    e.preventDefault()
    void stopStream().then(() => app.quit())
  })
}

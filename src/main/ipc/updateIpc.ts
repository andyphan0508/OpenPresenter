import { app, ipcMain } from 'electron'
import {
  cancelDownload,
  checkForUpdates,
  downloadUpdate,
  getUpdateState,
  openInstaller,
  openReleasePage,
  setAutoCheck,
  skipVersion,
  startUpdateSchedule
} from '../services/updateService'

export function registerUpdateIpc(): void {
  ipcMain.handle('updates:state', () => getUpdateState())
  ipcMain.handle('updates:check', () => checkForUpdates(true))
  ipcMain.handle('updates:set-auto', (_e, on: boolean) => setAutoCheck(on !== false))
  ipcMain.handle('updates:download', () => downloadUpdate())
  ipcMain.handle('updates:cancel', () => cancelDownload())
  ipcMain.handle('updates:open', () => openInstaller())
  ipcMain.handle('updates:open-page', () => openReleasePage())
  ipcMain.handle('updates:skip', () => skipVersion())
  ipcMain.handle('updates:quit', () => app.quit())
  startUpdateSchedule()
}

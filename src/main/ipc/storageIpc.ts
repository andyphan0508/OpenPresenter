import { ipcMain } from 'electron'
import { loadData, saveData } from '../services/storageService'

export function registerStorageIpc(): void {
  ipcMain.handle('storage:load', () => loadData())
  // Autosave: async, so writing a big library never freezes the operator window mid-service.
  ipcMain.handle('storage:save-async', (_e, json: string) => typeof json === 'string' && saveData(json))
  // Sync so the final save on window close completes before the renderer goes away.
  // (Main handles messages in order, so this lands after any autosave still queued.)
  ipcMain.on('storage:save', (event, json: string) => {
    event.returnValue = typeof json === 'string' && saveData(json)
  })
}

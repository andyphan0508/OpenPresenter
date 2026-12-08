import { BrowserWindow, ipcMain, shell } from 'electron'
import { loadRenderer, preloadPath } from './loadRenderer'

// window.open frame name of the settings window (src/renderer/src/hooks/useSettingsWindow.ts)
const SETTINGS_FRAME = 'op-settings'

let mainWindow: BrowserWindow | null = null
let settingsWindow: BrowserWindow | null = null

// Renderer focus() can't un-minimize the settings window; main does it.
ipcMain.on('settings:raise', () => {
  if (!settingsWindow || settingsWindow.isDestroyed()) return
  if (settingsWindow.isMinimized()) settingsWindow.restore()
  settingsWindow.show()
  settingsWindow.focus()
})

export const getMainWindow = () => (mainWindow && !mainWindow.isDestroyed() ? mainWindow : null)

export function createMainWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1180,
    minHeight: 720,
    show: false,
    backgroundColor: '#161616',
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 14, y: 14 },
    webPreferences: { preload: preloadPath(), sandbox: false, contextIsolation: true }
  })

  win.on('ready-to-show', () => win.show())

  win.webContents.setWindowOpenHandler((details) => {
    // Settings window: the renderer opens a blank child and portals its React tree into it (shares the store).
    if (details.frameName === SETTINGS_FRAME && details.url === 'about:blank') {
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          title: 'Cài đặt',
          width: 900,
          height: 640,
          minWidth: 720,
          minHeight: 520,
          backgroundColor: '#0d0e11', // --c-app (dark)
          titleBarStyle: 'default',
          fullscreenable: false,
          show: true
        }
      }
    }
    if (/^https?:/.test(details.url)) shell.openExternal(details.url)
    return { action: 'deny' }
  })

  win.webContents.on('did-create-window', (child, details) => {
    if (details.frameName === SETTINGS_FRAME) settingsWindow = child
  })

  loadRenderer(win)
  mainWindow = win
  return win
}

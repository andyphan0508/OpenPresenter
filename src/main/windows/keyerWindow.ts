import { BrowserWindow } from 'electron'
import { attachDisplay } from './displayWindows'
import { loadRenderer, preloadPath } from './loadRenderer'

let win: BrowserWindow | null = null

// Hidden offscreen copy of the audience output; every repaint is handed to the video device as BGRA.
export function openKeyerWindow(width: number, height: number, fps: number, keyMode: string, onFrame: (bgra: () => Buffer) => void): void {
  closeKeyerWindow()
  win = new BrowserWindow({
    width,
    height,
    show: false,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    // deviceScaleFactor 1 → frame pixels = video size (Electron ≥42 defaults to 1; pinned so it never follows the screen).
    webPreferences: { preload: preloadPath(), sandbox: false, contextIsolation: true, offscreen: { deviceScaleFactor: 1 }, backgroundThrottling: false }
  })
  win.webContents.setFrameRate(fps)
  win.webContents.on('paint', (_e, _dirty, image) => {
    // Safety net if the frame ever comes out at another size.
    const { width: w, height: h } = image.getSize()
    // Lazy: dropped frames never pay for the resize + bitmap copy.
    onFrame(() => (w === width && h === height ? image : image.resize({ width, height, quality: 'good' })).toBitmap())
  })
  attachDisplay('keyer', win)
  loadRenderer(win, 'keyer', { key: keyMode })
}

export function closeKeyerWindow(): void {
  if (win && !win.isDestroyed()) win.destroy()
  win = null
}

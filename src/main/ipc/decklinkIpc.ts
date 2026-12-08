import { execFile } from 'child_process'
import { ipcMain, shell } from 'electron'
import type { DecklinkConfig, DecklinkHelp } from '../../preload'
import {
  closePlayback,
  decklinkInfo,
  decklinkStatus,
  FORMATS,
  openPlayback,
  pushFrame,
  setDecklinkError
} from '../services/decklinkService'
import { closeKeyerWindow, openKeyerWindow } from '../windows/keyerWindow'
import { tm } from '../i18n'

// System Settings → General → Login Items & Extensions → the given extension type.
const openSettings = (point: string) =>
  shell
    .openExternal(`x-apple.systempreferences:com.apple.ExtensionsPreferences?extensionPointIdentifier=${point}`)
    .catch(() => shell.openExternal('x-apple.systempreferences:com.apple.LoginItems-Settings.extension'))

// Fixed targets only — the renderer never passes a path or URL.
const HELP: Record<DecklinkHelp, () => Promise<unknown>> = {
  download: () => shell.openExternal('https://www.blackmagicdesign.com/support/family/capture-and-playback'),
  setup: () => shell.openPath('/Applications/Blackmagic Desktop Video/Desktop Video Setup.app'),
  'driver-extensions': () => openSettings('com.apple.system_extension.driver_extension.extension-point'),
  'camera-extensions': () => openSettings('com.apple.system_extension.cmio.extension-point'),
  // Re-submit Blackmagic's activation requests (macOS asks again).
  reactivate: () =>
    new Promise((resolve) =>
      execFile('launchctl', ['kickstart', '-k', `gui/${process.getuid?.()}/com.blackmagic-design.DesktopVideoDriverExtension`], () => resolve(undefined))
    )
}

const KEY_MODES = new Set(['external', 'internal', 'luma', 'chroma', 'full'])

export function stopDecklink() {
  closeKeyerWindow()
  closePlayback()
  return decklinkStatus()
}

async function startDecklink(cfg: DecklinkConfig) {
  const format = FORMATS.find((f) => f.id === cfg?.format)
  if (!format || !KEY_MODES.has(cfg.keyMode) || !Number.isInteger(cfg.deviceIndex) || cfg.deviceIndex < 0) {
    return setDecklinkError(tm('Cấu hình không hợp lệ'))
  }
  stopDecklink()
  try {
    const pb = await openPlayback(cfg)
    openKeyerWindow(pb.width, pb.height, format.fps, cfg.keyMode, pushFrame)
    return decklinkStatus()
  } catch (e) {
    closePlayback()
    return setDecklinkError(e instanceof Error ? e.message : String(e))
  }
}

export function registerDecklinkIpc(): void {
  ipcMain.handle('decklink:info', () => decklinkInfo())
  ipcMain.handle('decklink:start', (_e, cfg: DecklinkConfig) => startDecklink(cfg))
  ipcMain.handle('decklink:stop', () => stopDecklink())
  ipcMain.handle('decklink:open-help', (_e, target: DecklinkHelp) => Object.hasOwn(HELP, target) && HELP[target]())
}

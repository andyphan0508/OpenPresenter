import { ipcMain } from 'electron'
import { buildAppMenu, DEFAULT_MENU_STATE, type MenuState } from '../menu'

// The renderer reports what the checkbox items should show; rebuild the menu when it changes.
export function registerMenuIpc(): void {
  let last = JSON.stringify(DEFAULT_MENU_STATE)
  ipcMain.on('menu:state', (_e, state: MenuState) => {
    const next = JSON.stringify(state)
    if (next === last) return
    last = next
    buildAppMenu(state)
  })
}

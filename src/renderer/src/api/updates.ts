import type { UpdateState } from '../../../preload'

export type { UpdateState }

export const getUpdateState = () => window.api.updates.state()
export const checkUpdates = () => window.api.updates.check()
export const setAutoCheckUpdates = (on: boolean) => window.api.updates.setAuto(on)
export const downloadUpdate = () => window.api.updates.download()
export const cancelUpdateDownload = () => window.api.updates.cancel()
export const openInstaller = () => window.api.updates.open()
export const openReleasePage = () => window.api.updates.openPage()
export const skipUpdate = () => window.api.updates.skip()
export const quitApp = () => window.api.updates.quit()
export const onUpdateState = (cb: (s: UpdateState) => void) => window.api.updates.onState(cb)

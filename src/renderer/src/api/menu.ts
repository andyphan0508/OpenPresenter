export const onMenuAction = (cb: (id: string) => void) => window.api.menu.onAction(cb)

export const setMenuState = (state: { simpleMode: boolean; dark: boolean; bin: string | null; language: 'vi' | 'en' }) => window.api.menu.setState(state)
export const raiseSettingsWindow = () => window.api.menu.raiseSettings()

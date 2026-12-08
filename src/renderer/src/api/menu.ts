export const onMenuAction = (cb: (id: string) => void) => window.api.menu.onAction(cb)

export const setMenuState = (state: { simpleMode: boolean; dark: boolean; bin: string | null }) => window.api.menu.setState(state)

// Sections of the settings window, in sidebar order.
export const SETTINGS_SECTIONS = ['general', 'display', 'themes', 'blackmagic', 'remote', 'midi', 'performance', 'updates'] as const
export type SettingsSection = (typeof SETTINGS_SECTIONS)[number]

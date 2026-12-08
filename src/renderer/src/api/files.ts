import { t } from '../i18n'

// Dialog filter names are accessors so they follow the UI language when read.
export const FILTERS = {
  openLyrics: [{ name: 'OpenLyrics', extensions: ['xml'] }],
  songMarkdown: [{ get name() { return t('Bài hát (Markdown)') }, extensions: ['md', 'txt'] }],
  songIndex: [{ get name() { return t('Kho bài hát (JSON)') }, extensions: ['json'] }]
}

export const openTextFiles = (filters: { name: string; extensions: string[] }[], multiple = false) =>
  window.api.files.openText(filters, multiple)

export const saveTextFile = (defaultName: string, content: string, filters: { name: string; extensions: string[] }[]) =>
  window.api.files.saveText(defaultName, content, filters)

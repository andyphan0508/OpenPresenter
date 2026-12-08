import { EN } from './en'

export type Language = 'vi' | 'en'

let lang: Language = 'vi'
export const setLanguage = (l: Language): void => void (lang = l)
export const getLanguage = (): Language => lang

/**
 * Source strings are Vietnamese; English comes from the dictionary (i18n/en/*), falling back to the source.
 * `{name}` placeholders are filled from vars: t('Đã xoá {n} slide', { n: 3 }).
 * The App subtree remounts when the language changes (LanguageRoot), so plain calls in render are enough.
 */
export function t(vi: string, vars?: Record<string, string | number>): string {
  const s = lang === 'en' ? (EN[vi] ?? vi) : vi
  return vars ? s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : s
}

/**
 * Marks a Vietnamese string as a translation key without translating it yet — for module-level constants
 * (evaluated before the language is known). Translate where it is rendered: t(item.label).
 */
export const tk = (vi: string): string => vi

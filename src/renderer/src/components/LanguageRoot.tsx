import { Fragment, type ReactNode } from 'react'
import { setLanguage } from '../i18n'
import { useStore } from '../store'

// Applies settings.language before children render and remounts them on change, so t() needs no hook.
export function LanguageRoot({ children }: { children: ReactNode }) {
  const language = useStore((s) => s.settings.language) ?? 'vi'
  setLanguage(language)
  document.documentElement.lang = language
  return <Fragment key={language}>{children}</Fragment>
}

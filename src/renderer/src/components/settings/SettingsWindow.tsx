import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import type { RemoteStatus } from '../../api/remote'
import type { DecklinkControl } from '../../hooks/useDecklink'
import { OwnerDocumentContext } from '../../hooks/useOwnerDocument'
import { useSettingsWindow } from '../../hooks/useSettingsWindow'
import { getLanguage, t } from '../../i18n'
import { useStore } from '../../store'
import { SettingsShell } from './SettingsShell'

// The settings UI lives in its own OS window but is rendered by this (operator) renderer through a portal,
// so it shares the store and every hook. OwnerDocumentContext points primitives at the child document.
export function SettingsWindow({ remoteStatus, decklink }: { remoteStatus: RemoteStatus; decklink: DecklinkControl }) {
  const section = useStore((s) => s.settingsSection)
  const tick = useStore((s) => s.settingsTick)
  const scheme = useStore((s) => s.colorScheme)
  const motion = useStore((s) => s.settings.uiMotion)
  const openSettings = useStore((s) => s.openSettings)
  const closeSettings = useStore((s) => s.closeSettings)
  const root = useSettingsWindow(section !== null, tick, closeSettings)
  const doc = root?.ownerDocument

  useEffect(() => {
    if (!doc) return
    doc.title = t('Cài đặt')
    doc.documentElement.lang = getLanguage()
    doc.documentElement.className = scheme // page background / scrollbars follow the scheme
  }, [doc, scheme])

  if (!root || !doc || !section) return null
  return createPortal(
    <OwnerDocumentContext.Provider value={doc}>
      <div className={`${scheme} app-ui ${motion ? '' : 'motion-off'}`}>
        <SettingsShell section={section} onSection={openSettings} remoteStatus={remoteStatus} decklink={decklink} />
      </div>
    </OwnerDocumentContext.Provider>,
    root
  )
}

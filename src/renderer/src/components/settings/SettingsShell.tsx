import type { RemoteStatus } from '../../api/remote'
import type { SettingsSection } from '../../helpers/settingsSections'
import type { DecklinkControl } from '../../hooks/useDecklink'
import { t } from '../../i18n'
import { BlackmagicSettings } from './BlackmagicSettings'
import { DisplaySettings } from './DisplaySettings'
import { GeneralSettings } from './GeneralSettings'
import { MidiSettings } from './MidiSettings'
import { PerformanceSettings } from './PerformanceSettings'
import { RemoteSettings } from './RemoteSettings'
import { sectionMeta } from './sectionMeta'
import { SettingsSidebar } from './SettingsSidebar'
import { ThemesSettings } from './ThemesSettings'
import { UpdateSettings } from './UpdateSettings'

// Layout of the settings window: icon sidebar · page header · scrolling content · about line.
export function SettingsShell({ section, onSection, remoteStatus, decklink }: {
  section: SettingsSection
  onSection: (s: SettingsSection) => void
  remoteStatus: RemoteStatus
  decklink: DecklinkControl
}) {
  const meta = sectionMeta().find((s) => s.id === section)!
  return (
    <div className="flex h-screen bg-panel text-fg">
      <SettingsSidebar value={section} onChange={onSection} />
      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex-shrink-0 border-b border-line bg-head px-6 py-4">
          <h1 className="flex items-center gap-2 text-[17px] font-semibold text-fg">
            <span aria-hidden className="text-select">{meta.icon}</span>
            {meta.label}
          </h1>
          <p className="mt-0.5 text-xs text-muted">{meta.hint}</p>
        </header>
        <div id="settings-panel" role="tabpanel" aria-labelledby={`settings-tab-${section}`} className={`min-h-0 flex-1 ${meta.fill ? '' : 'overflow-y-auto p-6'}`}>
          {section === 'general' && <GeneralSettings />}
          {section === 'display' && <DisplaySettings />}
          {section === 'themes' && <ThemesSettings />}
          {section === 'blackmagic' && <BlackmagicSettings control={decklink} />}
          {section === 'remote' && <RemoteSettings status={remoteStatus} />}
          {section === 'midi' && <MidiSettings />}
          {section === 'performance' && <PerformanceSettings />}
          {section === 'updates' && <UpdateSettings />}
        </div>
        <footer className="flex-shrink-0 border-t border-line px-6 py-2 text-right text-2xs text-faint">
          {t('OpenPresenter {version}', { version: __APP_VERSION__ })}
        </footer>
      </main>
    </div>
  )
}

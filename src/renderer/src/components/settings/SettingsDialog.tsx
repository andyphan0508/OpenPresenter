import { useState } from 'react'
import type { RemoteStatus } from '../../api/remote'
import type { DecklinkControl } from '../../hooks/useDecklink'
import { Modal } from '../ui/Modal'
import { Tabs } from '../ui/Tabs'
import { BlackmagicSettings } from './BlackmagicSettings'
import { DisplaySettings } from './DisplaySettings'
import { MidiSettings } from './MidiSettings'
import { PerformanceSettings } from './PerformanceSettings'
import { RemoteSettings } from './RemoteSettings'
import { UpdateSettings } from './UpdateSettings'

type Tab = 'display' | 'blackmagic' | 'remote' | 'midi' | 'performance' | 'updates'

export function SettingsDialog({
  initialTab = 'display',
  remoteStatus,
  decklink,
  onClose
}: {
  initialTab?: Tab
  remoteStatus: RemoteStatus
  decklink: DecklinkControl
  onClose: () => void
}) {
  const [tab, setTab] = useState<Tab>(initialTab)
  return (
    <Modal title="Cài đặt" onClose={onClose} width="w-[680px]">
      <Tabs
        value={tab}
        onChange={setTab}
        className="-mx-5 -mt-5 mb-5 px-3"
        tabs={[
          { id: 'display', label: 'Màn hình & Theme' },
          { id: 'blackmagic', label: 'Blackmagic / Livestream' },
          { id: 'remote', label: 'Điều khiển từ xa' },
          { id: 'midi', label: 'MIDI' },
          { id: 'performance', label: 'Hiệu năng' },
          { id: 'updates', label: 'Cập nhật' }
        ]}
      />
      {tab === 'display' && <DisplaySettings />}
      {tab === 'blackmagic' && <BlackmagicSettings control={decklink} />}
      {tab === 'remote' && <RemoteSettings status={remoteStatus} />}
      {tab === 'midi' && <MidiSettings />}
      {tab === 'performance' && <PerformanceSettings />}
      {tab === 'updates' && <UpdateSettings />}
      <p className="mt-6 text-right text-2xs text-faint">OpenPresenter {__APP_VERSION__}</p>
    </Modal>
  )
}

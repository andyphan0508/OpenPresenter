import { FindReplaceDialog } from '../components/find/FindReplaceDialog'
import { ShortcutsDialog } from '../components/layout/ShortcutsDialog'
import { StatusBar } from '../components/layout/StatusBar'
import { OptimizeStatus } from '../components/media/OptimizeStatus'
import { Toast } from '../components/ui/Toast'
import { SlideJumpOverlay } from '../components/show/SlideJumpOverlay'
import { Pro6Layout } from '../components/layout/Pro6Layout'
import { Pro6Toolbar } from '../components/layout/Pro6Toolbar'
import { Pro7Layout } from '../components/layout/Pro7Layout'
import { Toolbar } from '../components/layout/Toolbar'
import { PptxImportDialog } from '../components/import/PptxImportDialog'
import { SongRepoDialog } from '../components/library/SongRepoDialog'
import { SettingsDialog } from '../components/settings/SettingsDialog'
import { useAudioPlayer } from '../hooks/useAudioPlayer'
import { useAutoAdvance } from '../hooks/useAutoAdvance'
import { useDecklink } from '../hooks/useDecklink'
import { useDisplayWindows } from '../hooks/useDisplayWindows'
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts'
import { useMidi } from '../hooks/useMidi'
import { useOutputSync } from '../hooks/useOutputSync'
import { useRemoteBridge } from '../hooks/useRemoteBridge'
import { useStageSync } from '../hooks/useStageSync'
import { useVideoPerf } from '../hooks/useVideoPerf'
import { useStore } from '../store'

// Operator console. Side effects (output/stage/remote/MIDI/keys) live in hooks; the arrangement is
// ProPresenter 7 or 6 style (Settings › uiLayout). Each layout mounts the preview exactly once.
export function App() {
  const output = useOutputSync()
  const stage = useStageSync()
  const remoteStatus = useRemoteBridge()
  const displays = useDisplayWindows()
  const decklink = useDecklink()
  useKeyboardShortcuts()
  useAutoAdvance()
  useAudioPlayer() // the only place that plays audio
  useMidi()
  useVideoPerf()

  const colorScheme = useStore((s) => s.colorScheme)
  const pro6 = useStore((s) => s.settings.uiLayout === 'pro6')
  const motion = useStore((s) => s.settings.uiMotion)
  const dialog = useStore((s) => s.dialog)
  const openDialog = useStore((s) => s.openDialog)
  const close = () => openDialog(null)
  const toolbar = { displays: displays.open, remoteRunning: remoteStatus.running, onToggleDisplay: displays.toggle, decklink }
  const layout = { output, stage, outputOpen: displays.open.output, stageOpen: displays.open.stage }

  return (
    <div className={`${colorScheme} app-ui ${motion ? '' : 'motion-off'} flex h-screen flex-col overflow-hidden bg-app text-fg`}>
      {pro6 ? <Pro6Toolbar {...toolbar} /> : <Toolbar {...toolbar} />}

      {pro6 ? <Pro6Layout {...layout} /> : <Pro7Layout {...layout} />}

      <StatusBar />
      <Toast />
      <OptimizeStatus />
      <SlideJumpOverlay />

      {(dialog === 'settings' || dialog === 'remote' || dialog === 'blackmagic') && (
        <SettingsDialog initialTab={dialog === 'settings' ? 'display' : dialog} remoteStatus={remoteStatus} decklink={decklink} onClose={close} />
      )}
      {dialog === 'songRepo' && <SongRepoDialog onClose={close} />}
      {dialog === 'pptx' && <PptxImportDialog onClose={close} />}
      {dialog === 'shortcuts' && <ShortcutsDialog onClose={close} />}
      {dialog === 'findReplace' && <FindReplaceDialog onClose={close} />}
    </div>
  )
}

import { FindReplaceDialog } from '../components/find/FindReplaceDialog'
import { ShortcutsDialog } from '../components/layout/ShortcutsDialog'
import { StatusBar } from '../components/layout/StatusBar'
import { OptimizeStatus } from '../components/media/OptimizeStatus'
import { Toast } from '../components/ui/Toast'
import { SlideJumpOverlay } from '../components/show/SlideJumpOverlay'
import { MainLayout } from '../components/layout/MainLayout'
import { Toolbar } from '../components/layout/Toolbar'
import { PptxImportDialog } from '../components/import/PptxImportDialog'
import { ClipboardImportDialog } from '../components/import/ClipboardImportDialog'
import { SongRepoDialog } from '../components/library/SongRepoDialog'
import { SettingsDialog } from '../components/settings/SettingsDialog'
import { useAudioPlayer } from '../hooks/useAudioPlayer'
import { useAutoAdvance } from '../hooks/useAutoAdvance'
import { useDecklink } from '../hooks/useDecklink'
import { useDisplayWindows } from '../hooks/useDisplayWindows'
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts'
import { useMenuActions } from '../hooks/useMenuActions'
import { useMidi } from '../hooks/useMidi'
import { useOutputSync } from '../hooks/useOutputSync'
import { useRemoteBridge } from '../hooks/useRemoteBridge'
import { useStageSync } from '../hooks/useStageSync'
import { useVideoPerf } from '../hooks/useVideoPerf'
import { useUpdateSync } from '../hooks/useUpdates'
import { useStore } from '../store'

// Operator console. Side effects (output/stage/remote/MIDI/keys/menu) live in hooks; the preview is mounted once (MainLayout).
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
  useMenuActions(displays.toggle)
  useUpdateSync()

  const colorScheme = useStore((s) => s.colorScheme)
  const motion = useStore((s) => s.settings.uiMotion)
  const dialog = useStore((s) => s.dialog)
  const openDialog = useStore((s) => s.openDialog)
  const close = () => openDialog(null)
  const toolbar = { displays: displays.open, onToggleDisplay: displays.toggle, decklink }
  const layout = { output, stage, outputOpen: displays.open.output, stageOpen: displays.open.stage }

  return (
    <div className={`${colorScheme} app-ui ${motion ? '' : 'motion-off'} flex h-screen flex-col overflow-hidden bg-app text-fg`}>
      <Toolbar {...toolbar} />

      <MainLayout {...layout} />

      <StatusBar />
      <Toast />
      <OptimizeStatus />
      <SlideJumpOverlay />

      {(dialog === 'settings' || dialog === 'remote' || dialog === 'blackmagic' || dialog === 'midi' || dialog === 'performance') && (
        <SettingsDialog initialTab={dialog === 'settings' ? 'display' : dialog} remoteStatus={remoteStatus} decklink={decklink} onClose={close} />
      )}
      {dialog === 'songRepo' && <SongRepoDialog onClose={close} />}
      {dialog === 'pptx' && <PptxImportDialog onClose={close} />}
      {dialog === 'clipboard' && <ClipboardImportDialog onClose={close} />}
      {dialog === 'shortcuts' && <ShortcutsDialog onClose={close} />}
      {dialog === 'findReplace' && <FindReplaceDialog onClose={close} />}
    </div>
  )
}

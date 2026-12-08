import { MusicNotes, Plus } from '@phosphor-icons/react'
import { newSong } from '../../helpers/newItems'
import { t } from '../../i18n'
import { useStore } from '../../store'
import { OutlineSection } from '../layout/OutlineSection'
import { IconButton } from '../ui/IconButton'

// "Thư viện" block of the left outline: the song library (detail list opens below).
export function LibraryOutline() {
  const count = useStore((s) => s.songs.length)
  const active = useStore((s) => s.leftTab === 'library')
  const setLeftTab = useStore((s) => s.setLeftTab)
  return (
    <OutlineSection title={t('Thư viện')} actions={<IconButton size="sm" label={t('Bài hát mới')} icon={<Plus size={14} />} onClick={newSong} />}>
      <ul className="px-1.5 pb-2">
        <li>
          <button
            type="button"
            aria-current={active}
            onClick={() => setLeftTab('library')}
            className={`flex h-9 w-full items-center gap-2 rounded-md px-2 text-left text-[13px] cursor-pointer ${active ? 'bg-select/15 text-fg' : 'text-fg-2 hover:bg-raised'}`}
          >
            <MusicNotes size={14} className="flex-shrink-0 text-muted" />
            <span className="min-w-0 flex-1 truncate">{t('Bài hát')}</span>
            <span className="text-2xs text-muted">{count}</span>
          </button>
        </li>
      </ul>
    </OutlineSection>
  )
}

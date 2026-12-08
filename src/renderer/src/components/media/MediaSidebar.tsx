import { useState } from 'react'
import { COLOR_TAGS } from '../../constants/colorTags'
import { countAudio, countByTag, roleOf, type MediaFilter } from '../../helpers/mediaFilter'
import { t } from '../../i18n'
import { useStore } from '../../store'
import type { MediaItem } from '../../types'
import { useContextMenu } from '../ui/ContextMenu'
import { InlineInput } from './InlineInput'

const same = (a: MediaFilter, b: MediaFilter) => JSON.stringify(a) === JSON.stringify(b)

// ProPresenter 6 bin list: everything, background / foreground, audio, then the color tags (renamable).
export function MediaSidebar({ media, filter, onFilter }: { media: MediaItem[]; filter: MediaFilter; onFilter: (f: MediaFilter) => void }) {
  const names = useStore((s) => s.settings.colorTagNames)
  const [renaming, setRenaming] = useState<string | null>(null)
  const { openMenu, menuElement } = useContextMenu()

  const rename = (id: string, name: string | null) => {
    setRenaming(null)
    if (name) useStore.getState().updateSettings({ colorTagNames: { ...useStore.getState().settings.colorTagNames, [id]: name } })
  }

  const row = (f: MediaFilter, label: string, count: number, dot?: string, tagId?: string) => (
    <li key={label}>
      {tagId && renaming === tagId ? (
        <div className="px-2 py-1">
          <InlineInput initial={label} label={t('Tên thẻ màu')} onDone={(n) => rename(tagId, n)} />
        </div>
      ) : (
        <button
          type="button"
          aria-pressed={same(filter, f)}
          onClick={() => onFilter(f)}
          onDoubleClick={tagId ? () => setRenaming(tagId) : undefined}
          onContextMenu={tagId ? (e) => openMenu(e, [{ label: t('Đổi tên…'), onSelect: () => setRenaming(tagId) }]) : undefined}
          title={tagId ? t('Bấm đúp để đổi tên') : undefined}
          className={`flex h-7 w-full items-center gap-2 rounded-md px-2 text-left text-xs cursor-pointer ${same(filter, f) ? 'bg-select/15 text-fg' : 'text-fg-2 hover:bg-raised'}`}
        >
          {dot && <span className="h-2.5 w-2.5 flex-shrink-0 rounded-full" style={{ backgroundColor: dot }} />}
          <span className="min-w-0 flex-1 truncate">{label}</span>
          <span className="text-2xs text-muted">{count}</span>
        </button>
      )}
    </li>
  )

  return (
    <ul className="w-44 flex-shrink-0 space-y-0.5 overflow-y-auto border-r border-line p-1.5" aria-label={t('Danh mục media')}>
      {row({ by: 'all' }, t('Tất cả'), media.length)}
      {row({ by: 'role', role: 'background' }, t('Nền (Background)'), media.filter((m) => m.type !== 'audio' && roleOf(m) === 'background').length)}
      {row({ by: 'role', role: 'foreground' }, t('Tiền cảnh (Foreground)'), media.filter((m) => m.type !== 'audio' && roleOf(m) === 'foreground').length)}
      {row({ by: 'audio' }, t('Âm thanh'), countAudio(media))}
      <li role="separator" className="my-1 border-t border-line" />
      {COLOR_TAGS.map((c) => row({ by: 'tag', tag: c.id }, names[c.id] ?? t(c.name), countByTag(media, c.id), c.color, c.id))}
      {menuElement}
    </ul>
  )
}

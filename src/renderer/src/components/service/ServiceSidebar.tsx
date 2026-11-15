import { useCurrentPresentation } from '../../hooks/useSelectors'
import { useStore } from '../../store'
import { PresentationList } from './PresentationList'
import { ServiceItemList } from './ServiceItemList'

export function ServiceSidebar() {
  const pres = useCurrentPresentation()
  const pro6 = useStore((s) => s.settings.uiLayout === 'pro6')
  const contiguous = useStore((s) => s.settings.contiguous)
  const updateSettings = useStore((s) => s.updateSettings)
  return (
    <div className="flex h-full flex-col">
      <PresentationList />
      <div className="flex min-h-0 flex-1 flex-col border-t border-line">
        <div className="flex items-center gap-2 px-3 pb-1 pt-2">
          <h3 className="panel-title min-w-0 flex-1 truncate">{pres ? `Thứ tự · ${pres.name}` : 'Thứ tự chương trình'}</h3>
          {pro6 && (
            <label className="flex flex-shrink-0 items-center gap-1 text-2xs text-fg-2" title="Bật: cả buổi nhóm trong một trang cuộn. Tắt: chỉ mục đang chọn.">
              <input type="checkbox" checked={contiguous} onChange={(e) => updateSettings({ contiguous: e.target.checked })} className="accent-select" />
              Liền mạch
            </label>
          )}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <ServiceItemList />
        </div>
      </div>
    </div>
  )
}

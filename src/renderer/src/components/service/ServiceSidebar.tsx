import { useCurrentPresentation } from '../../hooks/useSelectors'
import { ServiceItemList } from './ServiceItemList'
import { t } from '../../i18n'

// Detail of the selected service: its items in order (the list of services lives in the left outline).
export function ServiceSidebar() {
  const pres = useCurrentPresentation()
  return (
    <div className="flex h-full flex-col">
      <div className="panel-head">
        <h3 className="panel-title min-w-0 flex-1 truncate">{pres ? t('Thứ tự · {name}', { name: pres.name }) : t('Thứ tự chương trình')}</h3>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <ServiceItemList />
      </div>
    </div>
  )
}

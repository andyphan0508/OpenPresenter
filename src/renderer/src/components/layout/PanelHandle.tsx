import { PanelResizeHandle } from 'react-resizable-panels'

export const PanelHandle = ({ vertical }: { vertical?: boolean }) => (
  <PanelResizeHandle className={`${vertical ? 'h-1' : 'w-1'} bg-line transition-colors hover:bg-select data-[resize-handle-state=drag]:bg-select`} />
)

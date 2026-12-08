import { SIMPLE_HIDDEN_BINS, SIMPLE_HIDDEN_TABS } from '../helpers/simpleMode'
import { useStore } from '../store'
import type { BottomBin, RightTab } from '../store/slices/uiSlice'

// What the operator console offers; Simple mode is decided here only, components just ask.
export function useUiFeatures() {
  const simple = useStore((s) => s.settings.simpleMode)
  return {
    simple,
    reflow: !simple,
    addMenu: !simple,
    hasBin: (bin: BottomBin) => !(simple && SIMPLE_HIDDEN_BINS.includes(bin)),
    hasTab: (tab: RightTab) => !(simple && SIMPLE_HIDDEN_TABS.includes(tab))
  }
}

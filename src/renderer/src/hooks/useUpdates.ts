import { useEffect } from 'react'
import { create } from 'zustand'
import { getUpdateState, onUpdateState, setAutoCheckUpdates, type UpdateState } from '../api/updates'
import { useStore } from '../store'

// Mirror of the main process update state (main owns checking / downloading; this only displays it).
export const useUpdates = create<UpdateState>(() => ({
  status: 'idle', currentVersion: __APP_VERSION__, version: '', notes: '', publishedAt: '', assetName: '', size: 0, progress: 0
}))

// Mount once in the operator window: follows main's state and tells main whether to auto-check.
export function useUpdateSync(): void {
  const auto = useStore((s) => s.settings.autoCheckUpdates)
  useEffect(() => {
    void getUpdateState().then((s) => useUpdates.setState(s))
    return onUpdateState((s) => useUpdates.setState(s))
  }, [])
  useEffect(() => void setAutoCheckUpdates(auto), [auto])
}

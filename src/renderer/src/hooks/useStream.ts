import { useCallback, useEffect, useState } from 'react'
import { getStreamInfo, getStreamStatus, onStreamStatus, type StreamDestId, type StreamInfo, type StreamPreset, type StreamStatus } from '../api/stream'
import { useClock } from './useClock'

const IDLE: StreamStatus = { running: false, starting: false, startedAt: null, dests: {}, recording: null }

// Live status pushed by main, plus the (non-secret) capability info and which keys are saved.
export function useStream() {
  const [status, setStatus] = useState<StreamStatus>(IDLE)
  const [info, setInfo] = useState<StreamInfo | null>(null)
  useEffect(() => {
    getStreamStatus().then(setStatus)
    getStreamInfo().then(setInfo)
    return onStreamStatus(setStatus)
  }, [])
  const now = useClock(1000)
  const elapsedSec = status.running && status.startedAt ? (now - status.startedAt) / 1000 : 0
  return { status, info, setInfo, elapsedSec }
}

// What the operator last chose (nothing secret: keys never come here).
export interface StreamPrefs {
  enabled: Record<StreamDestId, boolean>
  customUrl: string
  preset: StreamPreset
  audioDevice: { deviceId: string; label: string } | null
  record: boolean
  recordDir: string | null // null = default folder
}

const STORAGE_KEY = 'op-stream-prefs'
const DEFAULTS: StreamPrefs = {
  enabled: { youtube: true, facebook: false, custom: false },
  customUrl: '',
  preset: '1080p30',
  audioDevice: null,
  record: false,
  recordDir: null
}

export function useStreamPrefs(): [StreamPrefs, (patch: Partial<StreamPrefs>) => void] {
  const [prefs, setPrefs] = useState<StreamPrefs>(() => {
    try {
      return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') }
    } catch {
      return DEFAULTS
    }
  })
  const update = useCallback((patch: Partial<StreamPrefs>) => {
    setPrefs((p) => {
      const next = { ...p, ...patch }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      return next
    })
  }, [])
  return [prefs, update]
}

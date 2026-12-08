export type { StreamDestId, StreamDestState, StreamDestStatus, StreamInfo, StreamPreset, StreamStartOptions, StreamStatus } from '../../../preload'

export const getStreamInfo = () => window.api.stream.info()
export const getStreamStatus = () => window.api.stream.status()
export const startStream = (opts: Parameters<typeof window.api.stream.start>[0]) => window.api.stream.start(opts)
export const stopStream = () => window.api.stream.stop()
export const setStreamKey = (id: Parameters<typeof window.api.stream.setKey>[0], key: string | null) => window.api.stream.setKey(id, key)
export const pickRecordFolder = () => window.api.stream.pickFolder()
export const revealRecording = (path: string) => window.api.stream.revealRecording(path)
export const onStreamStatus = (cb: Parameters<typeof window.api.stream.onStatus>[0]) => window.api.stream.onStatus(cb)

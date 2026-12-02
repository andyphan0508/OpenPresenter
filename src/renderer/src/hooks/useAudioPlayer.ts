import { useEffect } from 'react'
import { mediaUrl } from '../api/media'
import { useStore } from '../store'

const FADE_MS = 600

// The one audio element of the app, in the control window only (output / stage / keyer never play sound).
let el: HTMLAudioElement | null = null
export const audioElement = (): HTMLAudioElement => (el ??= new Audio())

// Follows liveAudioId / loop / volume. Stopping fades out (never a hard cut on a live PA).
export function useAudioPlayer(): void {
  const id = useStore((s) => s.liveAudioId)
  const item = useStore((s) => s.media.find((m) => m.id === s.liveAudioId && m.type === 'audio'))
  const volume = useStore((s) => s.settings.audioVolume)
  const path = item?.path ?? null
  const loop = item?.loop === true

  // Start / switch / stop.
  useEffect(() => {
    const a = audioElement()
    if (!path) {
      if (a.paused) return
      const from = a.volume
      const t0 = performance.now()
      const timer = setInterval(() => {
        const k = Math.min(1, (performance.now() - t0) / FADE_MS)
        a.volume = from * (1 - k)
        if (k < 1) return
        clearInterval(timer)
        a.pause()
        a.volume = useStore.getState().settings.audioVolume
      }, 30)
      return () => clearInterval(timer) // a new track arrived mid-fade: it takes over
    }
    a.volume = useStore.getState().settings.audioVolume
    a.src = mediaUrl(path)
    a.currentTime = 0
    a.play().catch(() => useStore.getState().setLiveAudio(null)) // missing / unsupported file
  }, [id, path])

  useEffect(() => {
    audioElement().loop = loop
  }, [loop])

  useEffect(() => {
    if (path) audioElement().volume = volume
  }, [volume, path])

  // Track finished (not looping): the layer is empty again.
  useEffect(() => {
    const a = audioElement()
    const ended = () => useStore.getState().setLiveAudio(null)
    a.addEventListener('ended', ended)
    return () => a.removeEventListener('ended', ended)
  }, [])
}

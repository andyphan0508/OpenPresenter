import { useEffect } from 'react'
import { probeVideo } from '../api/media'
import { measureVideo, needsPerfCheck } from '../helpers/videoPerf'
import { useStore } from '../store'
import { untracked } from '../store/history'

// Anything measured before this launch is measured again: the result depends on the machine's GPU.
const SESSION_START = Date.now()
const inFlight = new Set<string>()

// Measures every video in the media bin one at a time (a few KB read each) and stores the result on the item.
export function useVideoPerf(): void {
  const media = useStore((s) => s.media)
  useEffect(() => {
    const todo = media.filter((m) => needsPerfCheck(m, SESSION_START) && !inFlight.has(m.id + m.path))
    if (!todo.length) return
    todo.forEach((m) => inFlight.add(m.id + m.path))
    void (async () => {
      for (const m of todo) {
        const perf = await measureVideo(await probeVideo(m.path), (c) => navigator.mediaCapabilities.decodingInfo(c))
        // Skip when the item changed meanwhile (removed, or switched to another file).
        untracked(() => {
          const cur = useStore.getState().media.find((x) => x.id === m.id)
          if (cur?.path === m.path) useStore.getState().updateMedia(m.id, { perf })
        })
        inFlight.delete(m.id + m.path)
      }
    })()
  }, [media])
}

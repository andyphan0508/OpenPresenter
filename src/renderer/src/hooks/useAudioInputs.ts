import { t } from '../i18n'
import { useEffect, useRef, useState } from 'react'

export interface AudioInput {
  deviceId: string
  label: string
}

// Microphone / mixer inputs. Labels stay empty until the page has had audio access once, so open (and close) a stream first.
export function useAudioInputs(enabled: boolean): { inputs: AudioInput[]; denied: boolean } {
  const [inputs, setInputs] = useState<AudioInput[]>([])
  const [denied, setDenied] = useState(false)
  useEffect(() => {
    if (!enabled) return
    let dead = false
    const list = async () => {
      const all = await navigator.mediaDevices.enumerateDevices()
      if (dead) return
      setInputs(
        all
          .filter((d) => d.kind === 'audioinput' && d.deviceId !== 'default' && d.deviceId !== 'communications')
          .map((d) => ({ deviceId: d.deviceId, label: d.label || t('Ngõ vào âm thanh') }))
      )
    }
    navigator.mediaDevices
      .getUserMedia({ audio: true })
      .then((s) => s.getTracks().forEach((t) => t.stop()))
      .catch(() => setDenied(true))
      .finally(list)
    navigator.mediaDevices.addEventListener('devicechange', list)
    return () => {
      dead = true
      navigator.mediaDevices.removeEventListener('devicechange', list)
    }
  }, [enabled])
  return { inputs, denied }
}

// Peak level 0..1 of one input, for the meter. Raw capture (no voice processing), same as the stream itself.
export function useAudioLevel(deviceId: string | null, enabled: boolean): number {
  const [level, setLevel] = useState(0)
  const peak = useRef(0)
  useEffect(() => {
    peak.current = 0
    setLevel(0)
    if (!deviceId || !enabled) return
    let stream: MediaStream | null = null
    let ctx: AudioContext | null = null
    let raf = 0
    let dead = false
    navigator.mediaDevices
      .getUserMedia({ audio: { deviceId: { exact: deviceId }, echoCancellation: false, noiseSuppression: false, autoGainControl: false } })
      .then((s) => {
        if (dead) return s.getTracks().forEach((t) => t.stop())
        stream = s
        ctx = new AudioContext()
        const an = ctx.createAnalyser()
        an.fftSize = 1024
        ctx.createMediaStreamSource(s).connect(an)
        const buf = new Float32Array(an.fftSize)
        const loop = () => {
          an.getFloatTimeDomainData(buf)
          let m = 0
          for (const v of buf) m = Math.max(m, Math.abs(v))
          peak.current = Math.max(m, peak.current * 0.9) // quick attack, slow release
          setLevel(Math.min(1, Math.sqrt(peak.current)))
          raf = requestAnimationFrame(loop)
        }
        loop()
      })
      .catch(() => {})
    return () => {
      dead = true
      cancelAnimationFrame(raf)
      stream?.getTracks().forEach((t) => t.stop())
      ctx?.close()
    }
  }, [deviceId, enabled])
  return level
}

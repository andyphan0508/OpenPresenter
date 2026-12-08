/// <reference lib="dom" />
// Preload of the hidden livestream encoder window (see main/windows/streamWindow.ts). Everything runs here, in the
// preload's own V8 context, because VideoFrames cannot cross the context-isolation boundary.
import { ipcRenderer, sharedTexture } from 'electron'

interface Options {
  width: number
  height: number
  fps: number
  videoBitrate: number
  audioDevice: { deviceId: string; label: string } | null
}

const SAMPLE_RATE = 48000
const CHANNELS = 2
const BLOCK = 2048 // samples per ScriptProcessor callback (~43 ms)

let held: VideoFrame | null = null // newest frame from the source window; re-encoded each tick so a static slide keeps a steady fps
let venc: VideoEncoder | null = null
let aenc: AudioEncoder | null = null
let tick: ReturnType<typeof setInterval> | null = null
let actx: AudioContext | null = null
let stream: MediaStream | null = null

// Always release, or main stalls after ~12 frames.
sharedTexture.setSharedTextureReceiver(async ({ importedSharedTexture }) => {
  try {
    const vf = importedSharedTexture.getVideoFrame()
    held?.close()
    held = vf
  } finally {
    importedSharedTexture.release()
  }
})

const toBytes = (c: EncodedVideoChunk | EncodedAudioChunk) => {
  const b = new Uint8Array(c.byteLength)
  c.copyTo(b)
  return b
}

async function pickDevice(want: Options['audioDevice']): Promise<string | undefined> {
  if (!want) return undefined
  // deviceIds differ between origins (dev server vs file://), so fall back to the label.
  const all = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audioinput')
  return (all.find((d) => d.deviceId === want.deviceId) ?? all.find((d) => want.label && d.label === want.label))?.deviceId
}

async function start(o: Options): Promise<void> {
  const t0 = performance.now()
  const nowUs = () => Math.round((performance.now() - t0) * 1000)

  // --- video ---
  const codec = o.height >= 1000 ? 'avc1.640028' : o.height >= 700 ? 'avc1.4d001f' : 'avc1.4d001e'
  const vcfg = {
    codec,
    width: o.width,
    height: o.height,
    bitrate: o.videoBitrate,
    framerate: o.fps,
    hardwareAcceleration: 'prefer-hardware',
    avc: { format: 'annexb' },
    latencyMode: 'realtime',
    bitrateMode: 'constant'
  } as VideoEncoderConfig
  if (!(await VideoEncoder.isConfigSupported(vcfg)).supported) delete (vcfg as { bitrateMode?: string }).bitrateMode
  venc = new VideoEncoder({
    output: (chunk) => ipcRenderer.send('enc:video', chunk.timestamp, chunk.type === 'key', toBytes(chunk)),
    error: (e) => ipcRenderer.send('enc:warn', `Mã hoá video lỗi: ${e.message}`)
  })
  venc.configure(vcfg)

  let n = 0
  const keyEvery = o.fps * 2
  tick = setInterval(() => {
    if (!held || !venc || venc.state !== 'configured') return
    if (venc.encodeQueueSize > 3) return n++ // the encoder is behind: skip
    const f = new VideoFrame(held, { timestamp: nowUs() })
    venc.encode(f, { keyFrame: n++ % keyEvery === 0 })
    f.close()
  }, 1000 / o.fps)

  // --- audio: the mixer feed (or silence) -> AudioEncoder ---
  aenc = new AudioEncoder({
    output: (chunk) => ipcRenderer.send('enc:audio', chunk.timestamp, toBytes(chunk)),
    error: (e) => ipcRenderer.send('enc:warn', `Mã hoá âm thanh lỗi: ${e.message}`)
  })
  aenc.configure({ codec: 'mp4a.40.2', sampleRate: SAMPLE_RATE, numberOfChannels: CHANNELS, bitrate: 160000, aac: { format: 'aac' } } as AudioEncoderConfig)

  actx = new AudioContext({ sampleRate: SAMPLE_RATE })
  const proc = actx.createScriptProcessor(BLOCK, CHANNELS, CHANNELS)
  let samples = 0
  let aStart = -1
  proc.onaudioprocess = (e) => {
    if (!aenc || aenc.state !== 'configured') return
    if (aStart < 0) aStart = nowUs() - Math.round((BLOCK / SAMPLE_RATE) * 1e6)
    const data = new Float32Array(BLOCK * CHANNELS) // planar: ch0 then ch1; the output buffer stays silent
    for (let c = 0; c < CHANNELS; c++) data.set(e.inputBuffer.getChannelData(Math.min(c, e.inputBuffer.numberOfChannels - 1)), c * BLOCK)
    const ad = new AudioData({ format: 'f32-planar', sampleRate: SAMPLE_RATE, numberOfFrames: BLOCK, numberOfChannels: CHANNELS, timestamp: aStart + Math.round((samples / SAMPLE_RATE) * 1e6), data })
    samples += BLOCK
    aenc.encode(ad)
    ad.close()
  }
  proc.connect(actx.destination)
  try {
    const deviceId = await pickDevice(o.audioDevice)
    if (o.audioDevice && !deviceId) throw new Error('không tìm thấy thiết bị')
    if (o.audioDevice) {
      // A mixer feed: no voice processing at all.
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { deviceId: { exact: deviceId }, echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: CHANNELS }
      })
      actx.createMediaStreamSource(stream).connect(proc)
    }
  } catch (e) {
    ipcRenderer.send('enc:warn', `Không mở được ngõ vào âm thanh (${e instanceof Error ? e.message : e}) — phát không có tiếng`)
  }
}

async function stop(): Promise<void> {
  if (tick) clearInterval(tick)
  tick = null
  stream?.getTracks().forEach((t) => t.stop())
  await actx?.close().catch(() => {})
  await Promise.race([Promise.all([venc?.flush(), aenc?.flush()]).catch(() => {}), new Promise((r) => setTimeout(r, 1500))])
  venc?.close()
  aenc?.close()
  held?.close()
  held = venc = aenc = actx = stream = null
  ipcRenderer.send('enc:stopped')
}

ipcRenderer.on('enc:start', (_e, o: Options) => {
  start(o).then(
    () => ipcRenderer.send('enc:started'),
    (e) => ipcRenderer.send('enc:failed', `Không khởi động được bộ mã hoá: ${e instanceof Error ? e.message : e}`)
  )
})
ipcRenderer.on('enc:stop', () => void stop())
window.addEventListener('DOMContentLoaded', () => ipcRenderer.send('enc:ready'))

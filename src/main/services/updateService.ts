import { app, net, shell } from 'electron'
import fs from 'fs'
import path from 'path'
import { getMainWindow } from '../windows/mainWindow'
import type { UpdateState } from '../../preload'
import { isAllowedDownloadUrl, isNewer, pickAsset, type ReleaseAsset } from './updateRules'
import { tm } from '../i18n'

// Builds are unsigned, so there is no silent install: we find the release on GitHub, download the
// installer into Downloads and open it with the OS; the operator drags / clicks through it.

const API_URL = 'https://api.github.com/repos/andyphan0508/OpenPresenter/releases/latest'
const FIRST_CHECK_MS = 15_000
const EVERY_MS = 6 * 3600_000
const MAX_NOTES = 1200
const MAX_REDIRECTS = 5

// Dev only: OP_UPDATE_URL swaps the API URL for a local mock, whose own origin is then allowed for downloads
// (and opening the file is stubbed). Packaged builds ignore it.
const override = !app.isPackaged && process.env.OP_UPDATE_URL ? process.env.OP_UPDATE_URL : ''
const mockOrigin = override && /^http:\/\/127\.0\.0\.1[:/]/.test(override) ? new URL(override).origin : undefined

let state: UpdateState = blank('idle')
let asset: ReleaseAsset | null = null
let pageUrl = ''
let autoCheck = true
let download: AbortController | null = null

function blank(status: UpdateState['status']): UpdateState {
  return { status, currentVersion: app.getVersion(), version: '', notes: '', publishedAt: '', assetName: '', size: 0, progress: 0 }
}

function emit(patch: Partial<UpdateState>): void {
  state = { ...state, ...patch }
  getMainWindow()?.webContents.send('updates:state', state)
}

const skipFile = () => path.join(app.getPath('userData'), 'update-skip.txt')
const skippedVersion = () => {
  try {
    return fs.readFileSync(skipFile(), 'utf-8').trim()
  } catch {
    return ''
  }
}

const cut = (s: string) => {
  const t = s.replace(/\r/g, '').trim()
  return t.length <= MAX_NOTES ? t : t.slice(0, t.lastIndexOf('\n', MAX_NOTES) > 200 ? t.lastIndexOf('\n', MAX_NOTES) : MAX_NOTES) + '\n…'
}

export const getUpdateState = () => state
export const setAutoCheck = (on: boolean) => void (autoCheck = on)

// manual: from the menu / buttons — reports "up to date" and errors. Auto: silent unless there is something new.
export async function checkForUpdates(manual: boolean): Promise<void> {
  if (['checking', 'downloading', 'downloaded'].includes(state.status)) return
  if (manual) emit({ ...blank('checking'), error: undefined })
  try {
    const res = await net.fetch(override || API_URL, {
      headers: { 'User-Agent': 'OpenPresenter-Updater', Accept: 'application/vnd.github+json' },
      signal: AbortSignal.timeout(10_000)
    })
    // No release published yet is not a failure.
    if (res.status === 404) return manual ? emit(blank('none')) : undefined
    if (!res.ok) throw new Error(tm('GitHub trả về lỗi {code}', { code: res.status }))
    const rel = (await res.json()) as { tag_name?: string; body?: string; published_at?: string; html_url?: string; draft?: boolean; prerelease?: boolean; assets?: ReleaseAsset[] }
    const tag = String(rel.tag_name ?? '')
    const current = app.getVersion()
    if (rel.draft || rel.prerelease || !isNewer(tag, current) || (!manual && tag.replace(/^v/, '') === skippedVersion())) {
      return manual ? emit(blank('none')) : undefined
    }
    const picked = pickAsset(Array.isArray(rel.assets) ? rel.assets : [], process.platform, process.arch)
    asset = picked && isAllowedDownloadUrl(picked.browser_download_url, mockOrigin) ? picked : null
    pageUrl = /^https:\/\/github\.com\//.test(rel.html_url ?? '') ? rel.html_url! : ''
    emit({
      ...blank('available'),
      version: tag.replace(/^v/, ''),
      notes: cut(String(rel.body ?? '')),
      publishedAt: String(rel.published_at ?? ''),
      assetName: asset ? path.basename(asset.name) : '',
      size: asset?.size ?? 0
    })
  } catch (e) {
    if (manual) emit({ ...blank('error'), error: (e as Error).name === 'TimeoutError' ? tm('Hết thời gian chờ GitHub') : (e as Error).message })
  }
}

export function startUpdateSchedule(): void {
  const tick = () => autoCheck && void checkForUpdates(false)
  setTimeout(() => {
    tick()
    setInterval(tick, EVERY_MS).unref()
  }, FIRST_CHECK_MS).unref()
}

export function skipVersion(): void {
  if (state.version) fs.writeFileSync(skipFile(), state.version)
  emit(blank('none'))
}

// GET that checks every redirect hop against the allow-list (net.fetch cannot do manual redirects).
function requestAllowed(url: string, signal: AbortSignal): Promise<Electron.IncomingMessage> {
  return new Promise((resolve, reject) => {
    if (!isAllowedDownloadUrl(url, mockOrigin)) return reject(new Error(tm('Địa chỉ tải không được phép')))
    const req = net.request({ url, redirect: 'manual', headers: { 'User-Agent': 'OpenPresenter-Updater' } })
    let hops = 0
    const stop = () => req.abort()
    signal.addEventListener('abort', stop, { once: true })
    req.on('redirect', (_status, _method, to) => {
      if (++hops > MAX_REDIRECTS) return req.abort(), reject(new Error(tm('Quá nhiều lần chuyển hướng')))
      if (!isAllowedDownloadUrl(to, mockOrigin)) return req.abort(), reject(new Error(tm('Địa chỉ tải không được phép')))
      req.followRedirect()
    })
    req.on('response', (res) => (res.statusCode >= 200 && res.statusCode < 300 ? resolve(res) : (req.abort(), reject(new Error(tm('Máy chủ trả về lỗi {code}', { code: res.statusCode }))))))
    req.on('error', reject)
    req.on('abort', () => reject(new Error(tm('Đã hủy'))))
    req.end()
  })
}

let file = ''

export async function downloadUpdate(): Promise<void> {
  if ((state.status !== 'available' && state.status !== 'error') || !asset) return
  const name = path.basename(asset.name)
  const dest = path.join(app.getPath('downloads'), name)
  const part = dest + '.part'
  const total = asset.size
  const ctl = (download = new AbortController())
  emit({ status: 'downloading', progress: 0, error: undefined })
  let out: fs.WriteStream | null = null
  try {
    const res = await requestAllowed(asset.browser_download_url, ctl.signal)
    out = fs.createWriteStream(part)
    let got = 0
    let last = 0
    for await (const chunk of res as unknown as AsyncIterable<Buffer>) {
      got += chunk.length
      if (!out.write(chunk)) await new Promise<void>((r) => out!.once('drain', () => r()))
      const now = Date.now()
      if (total && now - last >= 250) {
        last = now
        emit({ progress: Math.min(got / total, 1) })
      }
    }
    await new Promise<void>((resolve, reject) => out!.end((e?: Error | null) => (e ? reject(e) : resolve())))
    if (total && got !== total) throw new Error(tm('Tệp tải về không đủ ({got}/{total} byte)', { got, total }))
    fs.renameSync(part, dest)
    file = dest
    emit({ status: 'downloaded', progress: 1 })
    openInstaller()
  } catch (e) {
    out?.destroy()
    fs.rmSync(part, { force: true })
    if (ctl.signal.aborted) emit({ status: 'available', progress: 0 })
    else emit({ status: 'error', error: (e as Error).message })
  } finally {
    download = null
  }
}

export const cancelDownload = () => download?.abort()

// The only thing we ever run: the OS opens the .dmg / installer for the operator.
export function openInstaller(): void {
  if (state.status !== 'downloaded' || !file) return
  if (override) console.log('[updates] open (stubbed):', file)
  else void shell.openPath(file)
}

export function openReleasePage(): void {
  if (pageUrl) void shell.openExternal(pageUrl)
}

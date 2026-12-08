// Pure rules of the update checker (no Electron imports, so scripts/checks can run them).

export interface ReleaseAsset {
  name: string
  browser_download_url: string
  size: number
}

type Version = { n: [number, number, number]; pre: string[] }

// Strict x.y.z[-pre] with an optional leading "v". Anything else (an old "v1.0a" tag) is not a version.
export function parseVersion(tag: string): Version | null {
  const m = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/.exec(tag.trim())
  return m ? { n: [+m[1], +m[2], +m[3]], pre: m[4] ? m[4].split('.') : [] } : null
}

function cmpPre(a: string[], b: string[]): number {
  if (!a.length || !b.length) return a.length ? -1 : b.length ? 1 : 0 // a release outranks its prereleases
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if (a[i] === undefined) return -1
    if (b[i] === undefined) return 1
    const x = /^\d+$/.test(a[i]) ? +a[i] : a[i]
    const y = /^\d+$/.test(b[i]) ? +b[i] : b[i]
    if (x === y) continue
    if (typeof x !== typeof y) return typeof x === 'number' ? -1 : 1
    return x < y ? -1 : 1
  }
  return 0
}

// > 0 when a is newer; null when either is not a valid version.
export function compareVersions(a: string, b: string): number | null {
  const x = parseVersion(a)
  const y = parseVersion(b)
  if (!x || !y) return null
  for (let i = 0; i < 3; i++) if (x.n[i] !== y.n[i]) return x.n[i] > y.n[i] ? 1 : -1
  return cmpPre(x.pre, y.pre)
}

export const isNewer = (tag: string, current: string) => (compareVersions(tag, current) ?? 0) > 0

// Intel Macs get the plain .dmg, Apple Silicon the -arm64 one, Windows the NSIS .exe. Linux: none.
export function pickAsset(assets: ReleaseAsset[], platform: string, arch: string): ReleaseAsset | null {
  const has = (re: RegExp) => assets.filter((a) => re.test(a.name))
  if (platform === 'darwin') {
    const dmgs = has(/\.dmg$/i)
    return (arch === 'arm64' ? dmgs.find((a) => /arm64/i.test(a.name)) : dmgs.find((a) => !/arm64/i.test(a.name))) ?? null
  }
  if (platform === 'win32') return has(/\.exe$/i)[0] ?? null
  return null
}

// Downloads only come from GitHub. extraOrigin is the dev-only mock server (see updateService).
export function isAllowedDownloadUrl(url: string, extraOrigin?: string): boolean {
  try {
    const u = new URL(url)
    if (extraOrigin && u.origin === extraOrigin) return true
    return u.protocol === 'https:' && (u.hostname === 'github.com' || u.hostname.endsWith('.githubusercontent.com'))
  } catch {
    return false
  }
}

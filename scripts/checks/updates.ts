// Update checker rules: semver compare, installer choice per platform, download host allow-list.
import assert from 'node:assert/strict'
import { compareVersions, isAllowedDownloadUrl, isNewer, parseVersion, pickAsset } from '../../src/main/services/updateRules'

export function checkUpdates(): void {
  assert.equal(parseVersion('v1.0a'), null)
  assert.equal(parseVersion('latest'), null)
  assert.equal(isNewer('v1.0a', '1.1.0'), false)
  assert.equal(isNewer('v1.1.1', '1.1.0'), true)
  assert.equal(isNewer('v1.1.0', '1.1.0'), false)
  assert.equal(isNewer('1.10.0', '1.9.0'), true)
  assert.equal(isNewer('1.9.0', '1.10.0'), false)
  assert.equal(isNewer('1.1.0', '1.1.0-beta'), true)
  assert.equal(isNewer('1.1.0-beta', '1.1.0'), false)
  assert.equal(compareVersions('1.1.0-beta.2', '1.1.0-beta.10'), -1)
  assert.equal(compareVersions('1.1.0-rc', '1.1.0-beta'), 1)
  assert.equal(compareVersions('x', '1.0.0'), null)

  const a = (name: string) => ({ name, browser_download_url: `https://github.com/o/r/releases/download/v1/${name}`, size: 1 })
  const assets = [
    a('OpenPresenter-1.1.0.dmg'), a('OpenPresenter-1.1.0-arm64.dmg'), a('OpenPresenter-1.1.0-arm64.dmg.blockmap'),
    a('OpenPresenter-Setup-1.1.0.exe'), a('latest-mac.yml')
  ]
  assert.equal(pickAsset(assets, 'darwin', 'arm64')?.name, 'OpenPresenter-1.1.0-arm64.dmg')
  assert.equal(pickAsset(assets, 'darwin', 'x64')?.name, 'OpenPresenter-1.1.0.dmg')
  assert.equal(pickAsset(assets, 'win32', 'x64')?.name, 'OpenPresenter-Setup-1.1.0.exe')
  assert.equal(pickAsset(assets, 'linux', 'x64'), null)
  assert.equal(pickAsset([], 'darwin', 'arm64'), null)

  const ok = (u: string, o?: string) => isAllowedDownloadUrl(u, o)
  assert.equal(ok('https://github.com/o/r/releases/download/v1/x.dmg'), true)
  assert.equal(ok('https://objects.githubusercontent.com/x'), true)
  assert.equal(ok('http://github.com/x'), false)
  assert.equal(ok('https://evilgithub.com/x'), false)
  assert.equal(ok('https://github.com.evil.com/x'), false)
  assert.equal(ok('https://evil.com/x.githubusercontent.com'), false)
  assert.equal(ok('https://githubusercontent.com/x'), false)
  assert.equal(ok('not a url'), false)
  assert.equal(ok('http://127.0.0.1:9/x'), false)
  assert.equal(ok('http://127.0.0.1:9/x', 'http://127.0.0.1:9'), true)
  assert.equal(ok('http://127.0.0.1:8/x', 'http://127.0.0.1:9'), false)
}

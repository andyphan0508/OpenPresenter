// Builds the livestream engine (native/op-stream, Rust) for this machine and stages it for electron-builder:
// native/op-stream/dist/<arch>/op-stream  ->  Contents/Resources/op-stream (see extraResources in electron-builder.yml).
// Only Apple-silicon macs are built; elsewhere the app packages without it and shows "Livestream chưa hỗ trợ trên máy này".
import { spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync } from 'node:fs'

if (process.platform !== 'darwin' || process.arch !== 'arm64') {
  console.log('build:native: skipped (the livestream engine is built on Apple-silicon macs only)')
  process.exit(0)
}
const env = { ...process.env, PATH: `/opt/homebrew/bin:${process.env.PATH}` }
const r = spawnSync('cargo', ['build', '--release', '--manifest-path', 'native/op-stream/Cargo.toml'], { stdio: 'inherit', env })
if (r.error || r.status !== 0) {
  console.warn('build:native: cargo build failed or cargo is missing — packaging without livestream support')
  process.exit(0)
}
mkdirSync('native/op-stream/dist/arm64', { recursive: true })
copyFileSync('native/op-stream/target/release/op-stream', 'native/op-stream/dist/arm64/op-stream')
console.log('build:native: native/op-stream/dist/arm64/op-stream')

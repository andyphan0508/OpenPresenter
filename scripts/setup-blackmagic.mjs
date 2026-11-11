// Build macadam (Blackmagic DeckLink binding) against this project's Electron. Run: npm run setup:blackmagic
// macOS: macadam links /Library/Frameworks/DeckLinkAPI.framework at build time, which only exists once
// Blackmagic Desktop Video is installed. We compile the SDK's DeckLinkAPIDispatch.cpp instead, which loads
// that framework at runtime — so the build works without the drivers and the app reports it when missing.
import { execSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'

const run = (cmd, cwd) => execSync(cmd, { stdio: 'inherit', cwd })

run('npm install --ignore-scripts')

const dir = 'node_modules/macadam'
if (process.platform === 'darwin') {
  const gyp = `${dir}/binding.gyp`
  const src = readFileSync(gyp, 'utf8')
  const patched = src
    .replace('"src/timecode.cc" ],', '"src/timecode.cc", "decklink/Mac/include/DeckLinkAPIDispatch.cpp" ],')
    .replace(/'-F\/Library\/Frameworks',\s*'-framework', 'DeckLinkAPI'/, "'-framework', 'CoreFoundation'")
  if (patched !== src) writeFileSync(gyp, patched)
  if (!patched.includes('DeckLinkAPIDispatch.cpp') || patched.includes("'DeckLinkAPI'")) {
    throw new Error(`Không vá được ${gyp} — phiên bản macadam đã thay đổi?`)
  }
}

const electron = createRequire(import.meta.url)('electron/package.json').version
run(`npx --yes node-gyp rebuild --target=${electron} --dist-url=https://electronjs.org/headers`, dir)

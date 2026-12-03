import { app } from 'electron'
import fs from 'fs'
import path from 'path'

// Switches that must be known before the app is ready, so they live in a tiny file of their own
// (the main data file is the whole library — too big to parse at startup).
const file = () => path.join(app.getPath('userData'), 'gpu-flags.json')

export const readIgnoreGpuBlocklist = (): boolean => {
  try {
    return JSON.parse(fs.readFileSync(file(), 'utf-8')).ignoreGpuBlocklist === true
  } catch {
    return false
  }
}

export const writeIgnoreGpuBlocklist = (on: boolean): void => fs.writeFileSync(file(), JSON.stringify({ ignoreGpuBlocklist: on }))

// Call before app.whenReady(). Old machines: Chromium blocklists their GPU and falls back to software.
export function applyGpuFlags(): void {
  if (readIgnoreGpuBlocklist()) app.commandLine.appendSwitch('ignore-gpu-blocklist')
}

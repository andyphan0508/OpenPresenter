export interface DeviceFontFamily {
  family: string
  styles: string[]
}

interface LocalFontData {
  family: string
  style: string
}

let cache: Promise<DeviceFontFamily[]> | null = null

// Fonts installed on this machine. Needs the main process to grant the 'local-fonts' permission;
// resolves to [] when the API is missing or denied (the picker then shows only the basic list).
export function listDeviceFonts(): Promise<DeviceFontFamily[]> {
  cache ??= (async () => {
    try {
      const w = window as unknown as { queryLocalFonts?: () => Promise<LocalFontData[]> }
      if (!w.queryLocalFonts) return []
      const byFamily = new Map<string, Set<string>>()
      for (const f of await w.queryLocalFonts()) {
        if (!byFamily.has(f.family)) byFamily.set(f.family, new Set())
        byFamily.get(f.family)!.add(f.style)
      }
      return [...byFamily]
        .map(([family, styles]) => ({ family, styles: [...styles] }))
        .sort((a, b) => a.family.localeCompare(b.family, 'vi'))
    } catch {
      cache = null // allow a retry (e.g. permission granted later)
      return []
    }
  })()
  return cache
}

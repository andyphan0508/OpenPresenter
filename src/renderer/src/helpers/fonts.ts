// Pure font helpers: CSS stacks <-> display names, search folding, recent list.

export const BASIC_FONTS = [
  'sans-serif', 'serif', 'monospace', 'Arial', 'Helvetica Neue', 'Georgia', 'Times New Roman', 'Trebuchet MS', 'Verdana', 'Tahoma', 'Impact'
]

export const MAX_RECENT_FONTS = 8

const GENERIC = new Set(['serif', 'sans-serif', 'monospace', 'cursive', 'fantasy', 'system-ui', 'ui-serif', 'ui-sans-serif', 'ui-monospace', 'ui-rounded'])

export const isGenericFamily = (name: string) => GENERIC.has(name.trim().toLowerCase())

// Always quote real names (safe for spaces/digits); keep generics bare because quoting them makes them literal names.
export function fontStack(family: string): string {
  const name = family.trim()
  if (!name) return 'sans-serif'
  if (isGenericFamily(name)) return name.toLowerCase()
  return `"${name.replace(/[\\"]/g, '\\$&')}", sans-serif`
}

// First family of a CSS font-family value, unquoted (legacy bare names like Helvetica Neue included).
export function primaryFamily(value: string): string {
  const m = /^\s*(?:"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'|([^,]*))/.exec(value)
  if (!m) return ''
  const raw = m[1] ?? m[2]
  return raw !== undefined ? raw.replace(/\\(.)/g, '$1') : (m[3] ?? '').trim()
}

// Lowercase, no diacritics (đ too) so "chua" finds "Chúa".
export const foldText = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase()

// Most recent first, unique, capped.
export function pushRecentFont(list: string[], family: string): string[] {
  return [family, ...list.filter((f) => f !== family)].slice(0, MAX_RECENT_FONTS)
}

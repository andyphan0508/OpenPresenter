// i18n coverage: `node scripts/i18n-report.mjs [--list]`
// - t('…') keys with no English entry in src/renderer/src/i18n/en/*
// - Vietnamese string literals / JSX text NOT inside t() (per file), i.e. still untranslated UI.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

const ROOT = 'src/renderer/src'
const VN = /[ăâđêôơưàáạảãằắặẳẵầấậẩẫèéẹẻẽềếệểễìíịỉĩòóọỏõồốộổỗờớợởỡùúụủũừứựửữỳýỵỷỹ]/i
const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]))
const files = walk(ROOT).filter((f) => /\.tsx?$/.test(f) && !f.includes('/i18n/') && !f.endsWith('bibleBooks.ts')) // bible book names are content

const en = new Set()
for (const f of walk(join(ROOT, 'i18n/en'))) for (const m of readFileSync(f, 'utf8').matchAll(/^\s*(['"])((?:\\.|(?!\1).)*)\1\s*:/gm)) en.add(m[2].replace(/\\(.)/g, '$1'))

const missing = new Map()
const raw = []
for (const f of files) {
  const src = readFileSync(f, 'utf8')
  for (const m of src.matchAll(/\bt[km]?\(\s*(['"`])((?:\\.|(?!\1).)*)\1/g)) {
    const k = m[2].replace(/\\(.)/g, '$1')
    if (!en.has(k)) missing.set(k, f)
  }
  // Strip t(...) first-arg strings and comments, then count remaining VN literals.
  const rest = src
    .replace(/\/\/.*$/gm, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\bt[km]?\(\s*(['"`])((?:\\.|(?!\1).)*)\1/g, 't(')
  const lits = [...rest.matchAll(/(['"`])((?:\\.|(?!\1).)*)\1/g)].map((m) => m[2]).filter((s) => VN.test(s))
  const jsx = [...rest.matchAll(/>([^<>{}]*)</g)].map((m) => m[1].trim()).filter((s) => VN.test(s))
  if (lits.length + jsx.length) raw.push([f, lits.length + jsx.length, [...lits, ...jsx]])
}

raw.sort((a, b) => b[1] - a[1])
console.log(`t() keys without English: ${missing.size}`)
if (process.argv.includes('--list')) for (const [k, f] of missing) console.log(`  ${f}: ${k}`)
console.log(`Untranslated Vietnamese strings: ${raw.reduce((n, r) => n + r[1], 0)} in ${raw.length} files`)
for (const [f, n, s] of raw) console.log(`  ${n}\t${f}${process.argv.includes('--list') ? '\n      ' + s.join(' | ') : ''}`)

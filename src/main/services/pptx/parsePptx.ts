import { XMLParser } from 'fast-xml-parser'
import JSZip from 'jszip'
import path from 'path'
import { tcvn3ToUnicode, vniToUnicode } from './vnLegacy'
import { tm } from '../../i18n'

export interface PptxSlide {
  text: string
  notes: string
  images: string[] // zip paths under ppt/media/
}

// preserveOrder keeps run order; nodes look like { 'a:p': [children], ':@': { '@_attr': v } }.
type XNode = Record<string, any>
const parser = new XMLParser({ preserveOrder: true, ignoreAttributes: false, trimValues: false })

const tagOf = (n: XNode) => Object.keys(n).find((k) => k !== ':@' && k !== '#text') ?? '#text'
const kids = (n: XNode): XNode[] => (Array.isArray(n[tagOf(n)]) ? n[tagOf(n)] : [])
const attr = (n: XNode | undefined, name: string): string | undefined => n?.[':@']?.['@_' + name]
const child = (n: XNode, tag: string) => kids(n).find((c) => tagOf(c) === tag)
const find = (nodes: XNode[], tag: string): XNode | undefined => nodes.find((c) => tagOf(c) === tag)

// Text of a leaf like <a:t>…</a:t> (entities already decoded by the parser).
const leafText = (n: XNode) => kids(n).map((c) => (c['#text'] ?? '').toString()).join('')

const parseXml = async (zip: JSZip, file: string): Promise<XNode[] | null> => {
  const f = zip.file(file)
  return f ? (parser.parse(await f.async('string')) as XNode[]) : null
}

const resolve = (from: string, target: string) =>
  target.startsWith('/') ? target.slice(1) : path.posix.normalize(path.posix.join(path.posix.dirname(from), target))

interface Rel { id: string; type: string; target: string }

async function readRels(zip: JSZip, part: string): Promise<Rel[]> {
  const doc = await parseXml(zip, `${path.posix.dirname(part)}/_rels/${path.posix.basename(part)}.rels`)
  const root = doc && find(doc, 'Relationships')
  if (!root) return []
  return kids(root)
    .filter((n) => tagOf(n) === 'Relationship')
    .map((n) => ({ id: attr(n, 'Id') ?? '', type: attr(n, 'Type') ?? '', target: resolve(part, attr(n, 'Target') ?? '') }))
}

interface Shape { title: boolean; x: number; y: number; text: string }

// Legacy VNI-* / TCVN3 (.Vn*) fonts store 8-bit codes; decode by the run's font.
function decode(text: string, typeface?: string): string {
  if (!typeface) return text
  if (/^VNI[- ]/i.test(typeface)) return vniToUnicode(text)
  if (/^\.Vn/i.test(typeface)) return tcvn3ToUnicode(text)
  return text
}

const typefaceOf = (props?: XNode) => {
  const latin = props && child(props, 'a:latin')
  return latin ? attr(latin, 'typeface') : undefined
}

function paragraphText(p: XNode): string {
  const pc = kids(p)
  const pPr = find(pc, 'a:pPr')
  const fallback = typefaceOf(find(pc, 'a:endParaRPr')) ?? typefaceOf(pPr && child(pPr, 'a:defRPr'))
  let out = ''
  for (const n of pc) {
    const tag = tagOf(n)
    if (tag === 'a:br') out += '\n'
    else if (tag === 'a:r' || tag === 'a:fld') {
      if (tag === 'a:fld' && attr(n, 'type')?.startsWith('slidenum')) continue
      const rc = kids(n)
      const t = find(rc, 'a:t')
      if (t) out += decode(leafText(t), typefaceOf(find(rc, 'a:rPr')) ?? fallback)
    }
  }
  return out
}

const phTypeOf = (sp: XNode) => {
  const nv = child(sp, 'p:nvSpPr')
  const nvPr = nv && child(nv, 'p:nvPr')
  return attr(nvPr && child(nvPr, 'p:ph'), 'type')
}

function shapeOf(sp: XNode): Shape | null {
  const sc = kids(sp)
  const tx = find(sc, 'p:txBody')
  if (!tx) return null
  const text = kids(tx).filter((c) => tagOf(c) === 'a:p').map(paragraphText).join('\n')
  const phType = phTypeOf(sp)
  const off = (() => {
    const sp2 = find(sc, 'p:spPr')
    const xfrm = sp2 && child(sp2, 'a:xfrm')
    return xfrm && child(xfrm, 'a:off')
  })()
  return {
    title: phType === 'title' || phType === 'ctrTitle',
    x: off ? Number(attr(off, 'x')) || 0 : Infinity,
    y: off ? Number(attr(off, 'y')) || 0 : Infinity,
    text
  }
}

// All p:sp shapes of a shape tree, groups flattened (ponytail: group-local offsets are not mapped to slide space).
function collect(nodes: XNode[], out: Shape[] = []): Shape[] {
  for (const n of nodes) {
    const tag = tagOf(n)
    if (tag === 'p:sp') {
      const s = shapeOf(n)
      if (s) out.push(s)
    } else if (tag === 'p:grpSp') collect(kids(n), out)
  }
  return out
}

const spTree = (doc: XNode[] | null) => {
  const sld = doc && (find(doc, 'p:sld') ?? find(doc, 'p:notes'))
  const cSld = sld && child(sld, 'p:cSld')
  const tree = cSld && child(cSld, 'p:spTree')
  return tree ? kids(tree) : []
}

const clean = (t: string) =>
  t.normalize('NFC').split('\n').map((l) => l.replace(/\s+$/, '')).join('\n').replace(/\n{3,}/g, '\n\n').trim()

const byPosition = (a: Shape, b: Shape) => Number(b.title) - Number(a.title) || a.y - b.y || a.x - b.x

export async function parsePptx(buf: Buffer | Uint8Array): Promise<{ slides: PptxSlide[] }> {
  const zip = await JSZip.loadAsync(buf)
  const pres = await parseXml(zip, 'ppt/presentation.xml')
  if (!pres) throw new Error(tm('Không phải file PowerPoint (.pptx) hợp lệ'))
  const rels = await readRels(zip, 'ppt/presentation.xml')
  const root = find(pres, 'p:presentation')
  const lst = root && child(root, 'p:sldIdLst')
  const order = (lst ? kids(lst) : []).map((n) => attr(n, 'r:id')).filter(Boolean)
  const slideFiles = order.map((id) => rels.find((r) => r.id === id)?.target).filter((t): t is string => !!t)

  const slides: PptxSlide[] = []
  for (const file of slideFiles) {
    const doc = await parseXml(zip, file)
    const srels = await readRels(zip, file)
    const shapes = collect(spTree(doc)).sort(byPosition)
    const text = clean(shapes.map((s) => s.text).filter((t) => t.trim()).join('\n'))

    const notesPart = srels.find((r) => r.type.endsWith('/notesSlide'))?.target
    const notesDoc = notesPart ? await parseXml(zip, notesPart) : null
    const notes = clean(
      collectNotes(spTree(notesDoc)).filter((t) => t.trim()).join('\n')
    )

    const images = srels.filter((r) => r.type.endsWith('/image') && zip.file(r.target)).map((r) => r.target)
    slides.push({ text, notes, images: [...new Set(images)] })
  }
  return { slides }
}

// Notes: only the body placeholder (not slide number / slide image).
function collectNotes(nodes: XNode[], out: string[] = []): string[] {
  for (const n of nodes) {
    const tag = tagOf(n)
    if (tag === 'p:sp' && phTypeOf(n) === 'body') {
      const s = shapeOf(n)
      if (s) out.push(s.text)
    } else if (tag === 'p:grpSp') collectNotes(kids(n), out)
  }
  return out
}

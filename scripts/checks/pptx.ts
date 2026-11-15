import assert from 'node:assert/strict'
import JSZip from 'jszip'
import { parsePptx } from '../../src/main/services/pptx/parsePptx'
import { tcvn3ToUnicode, vniToUnicode } from '../../src/main/services/pptx/vnLegacy'
import { itemsToSongMarkdown, slidesToText, textToItems } from '../../src/renderer/src/helpers/pptxSlides'
import { parseSongMarkdown } from '../../src/renderer/src/helpers/songMarkdown'

const NS = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"'
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'

const para = (runs: string) => `<a:p>${runs}</a:p>`
const run = (t: string, font?: string) => `<a:r><a:rPr${font ? '' : ' lang="vi-VN"'}>${font ? `<a:latin typeface="${font}"/>` : ''}</a:rPr><a:t>${t}</a:t></a:r>`
const sp = (name: string, x: number, y: number, body: string, ph = '') =>
  `<p:sp><p:nvSpPr><p:cNvPr id="1" name="${name}"/><p:cNvSpPr/><p:nvPr>${ph}</p:nvPr></p:nvSpPr><p:spPr><a:xfrm><a:off x="${x}" y="${y}"/></a:xfrm></p:spPr><p:txBody>${body}</p:txBody></p:sp>`
const slide = (shapes: string) => `<?xml version="1.0"?><p:sld ${NS}><p:cSld><p:spTree>${shapes}</p:spTree></p:cSld></p:sld>`
const rels = (items: [string, string, string][]) =>
  `<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${items
    .map(([id, type, target]) => `<Relationship Id="${id}" Type="${REL}/${type}" Target="${target}"/>`).join('')}</Relationships>`

async function buildDeck() {
  const z = new JSZip()
  z.file('[Content_Types].xml', '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"/>')
  // sldIdLst order: slide2 first, then slide1 (file numbering differs from presentation order)
  z.file('ppt/presentation.xml', `<?xml version="1.0"?><p:presentation ${NS}><p:sldIdLst><p:sldId id="256" r:id="rId2"/><p:sldId id="257" r:id="rId1"/></p:sldIdLst></p:presentation>`)
  z.file('ppt/_rels/presentation.xml.rels', rels([['rId1', 'slide', 'slides/slide1.xml'], ['rId2', 'slide', 'slides/slide2.xml']]))

  // slide2 (shown first): body placed above... title declared last but must come first; body at y=100 before 500; group shape; a:br; entities
  z.file('ppt/slides/slide2.xml', slide(
    sp('Body low', 0, 500, para(run('Dòng thấp'))) +
    sp('Title', 0, 900, para(run('Hội Thánh')), '<p:ph type="title"/>') +
    `<p:grpSp><p:nvGrpSpPr/><p:grpSpPr/>${sp('Grouped', 0, 100, para(run('Một') + '<a:br/>' + run('Hai &amp; Ba')))}</p:grpSp>`
  ))
  z.file('ppt/slides/_rels/slide2.xml.rels', rels([['rId1', 'notesSlide', '../notesSlides/notesSlide1.xml'], ['rId2', 'image', '../media/image1.png']]))
  z.file('ppt/notesSlides/notesSlide1.xml', `<?xml version="1.0"?><p:notes ${NS}><p:cSld><p:spTree>${
    sp('num', 0, 0, para('<a:fld type="slidenum"><a:t>1</a:t></a:fld>'), '<p:ph type="sldNum"/>') +
    sp('notes', 0, 0, para(run('Ghi chú nhóm ca')), '<p:ph type="body"/>')}</p:spTree></p:cSld></p:notes>`)
  z.file('ppt/media/image1.png', Buffer.from([137, 80, 78, 71]))

  // slide1: legacy fonts + decomposed (NFD) Unicode text
  z.file('ppt/slides/slide1.xml', slide(
    sp('vni', 0, 0, para(run('Ñöùc Chuùa Trôøi', 'VNI-Times'))) +
    sp('tcvn', 0, 100, para(run('Héi Th¸nh', '.VnTime'))) +
    sp('nfd', 0, 200, para(run('Thố', 'Arial')))
  ))
  return z.generateAsync({ type: 'nodebuffer' })
}

export async function checkPptx() {
  // Legacy encodings (vectors derived from the published tables)
  assert.equal(vniToUnicode('Ñöùc Chuùa Trôøi'), 'Đức Chúa Trời')
  assert.equal(vniToUnicode('Thaùnh Ca'), 'Thánh Ca')
  assert.equal(vniToUnicode('Hoäi'), 'Hội')
  assert.equal(tcvn3ToUnicode('Héi Th¸nh'), 'Hội Thánh')
  assert.equal(tcvn3ToUnicode('§øc Chóa Trêi'), 'Đức Chúa Trời')
  assert.equal(vniToUnicode('yõ'), 'ỹ')

  const { slides } = await parsePptx(await buildDeck())
  assert.equal(slides.length, 2)
  // order follows sldIdLst; title first, then by y; group flattened; a:br and entities
  assert.equal(slides[0].text, 'Hội Thánh\nMột\nHai & Ba\nDòng thấp')
  assert.equal(slides[0].notes, 'Ghi chú nhóm ca')
  assert.deepEqual(slides[0].images, ['ppt/media/image1.png'])
  assert.equal(slides[1].text, 'Đức Chúa Trời\nHội Thánh\nThố')
  assert.equal(slides[1].text, slides[1].text.normalize('NFC'))
  assert.equal(slides[1].notes, '')

  // helper: blank-line split + labels
  const text = slidesToText([{ text: 'Câu 1. Chúa là\nnguồn sống' }, { text: 'ĐK: Hallelujah' }, { text: 'Chorus\nAmen' }, { text: 'Lời thường' }])
  const items = textToItems(text)
  assert.deepEqual(items.map((i) => i.label), ['Câu 1', 'Điệp khúc', 'Điệp khúc', undefined])
  assert.equal(items[0].content, 'Chúa là\nnguồn sống')
  assert.equal(items[2].content, 'Amen')
  const song = parseSongMarkdown(itemsToSongMarkdown('Bài thử', items))
  assert.deepEqual(song.slides.map((s) => s.sectionType), ['verse', 'chorus', 'chorus', 'verse'])
  assert.equal(song.title, 'Bài thử')

  console.log('check: pptx ok')
}

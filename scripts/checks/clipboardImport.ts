// Clipboard text → slides: split modes, labels, line endings, Unicode form, markdown round trip.
import assert from 'node:assert/strict'
import { DEFAULT_SPLIT, defaultTitle, sectionLabelOf, slidesToSongMarkdown, splitClipboardText, type SplitOptions } from '../../src/renderer/src/helpers/clipboardImport'
import { parseSongMarkdown } from '../../src/renderer/src/helpers/songMarkdown'

const split = (text: string, o: Partial<SplitOptions> = {}) => splitClipboardText(text, { ...DEFAULT_SPLIT, ...o })
const flat = (text: string, o: Partial<SplitOptions> = {}) => split(text, o).map((s) => (s.label ? `${s.label}|` : '') + s.content)

export function checkClipboardImport(): void {
  // Lines: every N non-empty lines; a blank line always breaks (the odd line ends its own slide)
  assert.deepEqual(flat('a\nb\nc\nd\ne'), ['a\nb', 'c\nd', 'e'])
  assert.deepEqual(flat('a\nb\nc\n\nd\ne\nf', { count: 3 }), ['a\nb\nc', 'd\ne\nf'])
  assert.deepEqual(flat('a\nb\nc\n\nd'), ['a\nb', 'c', 'd'])
  assert.deepEqual(flat('a\nb\nc', { count: 1 }), ['a', 'b', 'c'])
  assert.deepEqual(flat('a\n  \t\nb', { count: 5 }), ['a', 'b']) // whitespace-only line is blank

  // Paragraphs
  const para = 'a\nb\n\nc\n\n\nd\ne\n\nf'
  assert.deepEqual(flat(para, { mode: 'paragraphs', count: 1 }), ['a\nb', 'c', 'd\ne', 'f'])
  assert.deepEqual(flat(para, { mode: 'paragraphs', count: 2 }), ['a\nb\n\nc', 'd\ne\n\nf'])

  // Custom delimiter: own line, inline, several per line; delimiter removed
  assert.deepEqual(flat('a\nb\n//\nc\nd', { mode: 'delimiter' }), ['a\nb', 'c\nd'])
  assert.deepEqual(flat('a\nb // c\nd // e', { mode: 'delimiter' }), ['a\nb', 'c\nd', 'e'])
  assert.deepEqual(flat('a\n\nb\n---\nc', { mode: 'delimiter', delimiter: '---' }), ['a\n\nb', 'c']) // blank lines stay inside a slide
  assert.deepEqual(flat('a//b', { mode: 'delimiter', delimiter: '' }), ['a//b']) // empty delimiter = no split

  // Labels: removed from text, carried by following slides until the next one
  const song = '[ĐK]\nl1\nl2\nl3\nl4\n\nCâu 1:\nx\ny\nChorus\nz'
  assert.deepEqual(flat(song), ['ĐK|l1\nl2', 'ĐK|l3\nl4', 'Câu 1|x\ny', 'Chorus|z'])
  assert.deepEqual(flat(song, { detectLabels: false }), ['[ĐK]\nl1', 'l2\nl3', 'l4', 'Câu 1:\nx', 'y\nChorus', 'z'])
  assert.deepEqual(flat('intro line\nVerse 2\nIntro\nTag\nĐiệp khúc 2:\n[Bridge]\nk', { count: 9 }), ['intro line', 'Bridge|k']) // labels without text vanish
  for (const l of ['[ĐK]', 'Verse 1', 'Chorus', 'Điệp khúc', 'ĐK:', 'Câu 1', 'Khúc 2', 'Bridge', 'Intro', 'Tag', 'điệp khúc 2']) assert.ok(sectionLabelOf(l), l)
  for (const l of ['Chúa ơi', 'Câu chuyện của tôi', 'Tag line here', '']) assert.equal(sectionLabelOf(l), undefined, l)
  assert.deepEqual(split('ĐK:\nà ơi\n//\nb', { mode: 'delimiter' }).map((s) => s.label), ['ĐK', 'ĐK'])

  // CRLF / lone CR, NFC, leading + trailing blank lines
  assert.deepEqual(flat('a\r\nb\r\n\r\nc\r\n'), ['a\nb', 'c'])
  assert.deepEqual(flat('\n\n  \na\nb\n\n\n'), ['a\nb'])
  assert.equal(split('Chu\u0301a\nb')[0].content, 'Chúa\nb')
  assert.deepEqual(split('  \n\n'), [])
  assert.equal(defaultTitle('\n  [ĐK]\n  Chúa Là Tình Yêu \nb'), 'Chúa Là Tình Yêu')

  // Song markdown: exactly one section per slide, labels kept, syntax-looking lyrics stay lyrics
  const slides = split('[ĐK]\na\nb\nc\nd\n[x]\n# tag\n---\n\nplain', { detectLabels: false })
  const md = parseSongMarkdown(slidesToSongMarkdown('T', slides))
  assert.equal(md.slides.length, slides.length)
  assert.deepEqual(md.slides.map((s) => s.content.replace(/\u200b/g, '')), slides.map((s) => s.content))
  assert.equal(md.slides.every((s) => !s.translation), true)
  const labeled = split(song)
  const parsed = parseSongMarkdown(slidesToSongMarkdown('T', labeled))
  assert.deepEqual(parsed.slides.map((s) => [s.sectionLabel, s.content]), labeled.map((s) => [s.label, s.content]))
  assert.deepEqual(parsed.slides.map((s) => s.sectionType), ['chorus', 'chorus', 'verse', 'chorus'])
  assert.deepEqual(parseSongMarkdown(slidesToSongMarkdown('', split('a\nb\nc'))).slides.map((s) => s.sectionLabel), ['Câu 1', 'Câu 2'])
  console.log('check: clipboardImport ok')
}

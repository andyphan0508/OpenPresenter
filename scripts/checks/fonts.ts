import assert from 'node:assert/strict'
import { BASIC_FONTS, foldText, fontStack, primaryFamily, pushRecentFont } from '../../src/renderer/src/helpers/fonts'

export function checkFonts() {
  assert.equal(fontStack('Be Vietnam Pro'), '"Be Vietnam Pro", sans-serif')
  assert.equal(fontStack('sans-serif'), 'sans-serif')
  assert.equal(fontStack('Serif'), 'serif')
  for (const name of ['Be Vietnam Pro', 'Helvetica Neue', 'Noto Sans 2', '8bit Wonder', 'Quote"d', "It's", 'Back\\slash', 'Chữ Việt', ...BASIC_FONTS]) {
    assert.equal(primaryFamily(fontStack(name)), name, name)
  }
  // Legacy / hand-written values
  assert.equal(primaryFamily('Helvetica Neue'), 'Helvetica Neue')
  assert.equal(primaryFamily('sans-serif'), 'sans-serif')
  assert.equal(primaryFamily("'Times New Roman', serif"), 'Times New Roman')
  assert.equal(primaryFamily('Arial, Helvetica, sans-serif'), 'Arial')
  assert.equal(primaryFamily(''), '')

  assert.equal(foldText('Đồng Chúa'), 'dong chua')

  assert.deepEqual(pushRecentFont(['a', 'b', 'c'], 'b'), ['b', 'a', 'c'])
  const many = ['1', '2', '3', '4', '5', '6', '7', '8']
  assert.deepEqual(pushRecentFont(many, 'x'), ['x', '1', '2', '3', '4', '5', '6', '7'])
}

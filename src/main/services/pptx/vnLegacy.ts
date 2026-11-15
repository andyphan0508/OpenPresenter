// Legacy Vietnamese 8-bit encodings -> Unicode, for old church decks (VNI-* fonts, TCVN3/ABC ".Vn*" fonts).
// Table source: https://github.com/duydev/vietnamese-conversion (MIT, charsets.ts), with 4 VNI entries
// (y + hook/tilde, upper & lower) corrected against the published VNI-Windows table in
// https://github.com/thangqd/VNFontConverter (VNFontConverter.py; repo has no license file: only facts/mapping reused).
// Rows: [unicode, VNI, TCVN3]. TCVN3 uppercase accented = base letter + lowercase code (as in .VnTime fonts).
const ROWS: [string, string, string][] = [
  ['\u00c0', 'A\u00d8', 'A\u00b5'],
  ['\u00c1', 'A\u00d9', 'A\u00b8'],
  ['\u00c2', 'A\u00c2', '\u00a2'],
  ['\u00c3', 'A\u00d5', 'A\u00b7'],
  ['\u00c8', 'E\u00d8', 'E\u00cc'],
  ['\u00c9', 'E\u00d9', 'E\u00d0'],
  ['\u00ca', 'E\u00c2', '\u00a3'],
  ['\u00cc', '\u00cc', 'I\u00d7'],
  ['\u00cd', '\u00cd', 'I\u00dd'],
  ['\u00d2', 'O\u00d8', 'O\u00df'],
  ['\u00d3', 'O\u00d9', 'O\u00e3'],
  ['\u00d4', 'O\u00c2', '\u00a4'],
  ['\u00d5', 'O\u00d5', 'O\u00e2'],
  ['\u00d9', 'U\u00d8', 'U\u00ef'],
  ['\u00da', 'U\u00d9', 'U\u00f3'],
  ['\u00dd', 'Y\u00d9', 'Y\u00fd'],
  ['\u00e0', 'a\u00f8', '\u00b5'],
  ['\u00e1', 'a\u00f9', '\u00b8'],
  ['\u00e2', 'a\u00e2', '\u00a9'],
  ['\u00e3', 'a\u00f5', '\u00b7'],
  ['\u00e8', 'e\u00f8', '\u00cc'],
  ['\u00e9', 'e\u00f9', '\u00d0'],
  ['\u00ea', 'e\u00e2', '\u00aa'],
  ['\u00ec', '\u00ec', '\u00d7'],
  ['\u00ed', '\u00ed', '\u00dd'],
  ['\u00f2', 'o\u00f8', '\u00df'],
  ['\u00f3', 'o\u00f9', '\u00e3'],
  ['\u00f4', 'o\u00e2', '\u00ab'],
  ['\u00f5', 'o\u00f5', '\u00e2'],
  ['\u00f9', 'u\u00f8', '\u00ef'],
  ['\u00fa', 'u\u00f9', '\u00f3'],
  ['\u00fd', 'y\u00f9', '\u00fd'],
  ['\u0102', 'A\u00ca', '\u00a1'],
  ['\u0110', '\u00d1', '\u00a7'],
  ['\u0128', '\u00d3', 'I\u00dc'],
  ['\u0168', 'U\u00d5', 'U\u00f2'],
  ['\u01a0', '\u00d4', '\u00a5'],
  ['\u01af', '\u00d6', '\u00a6'],
  ['\u0103', 'a\u00ea', '\u00a8'],
  ['\u0111', '\u00f1', '\u00ae'],
  ['\u0129', '\u00f3', '\u00dc'],
  ['\u0169', 'u\u00f5', '\u00f2'],
  ['\u01a1', '\u00f4', '\u00ac'],
  ['\u01b0', '\u00f6', '\u00ad'],
  ['\u1ea0', 'A\u00cf', 'A\u00b9'],
  ['\u1ea2', 'A\u00db', 'A\u00b6'],
  ['\u1ea4', 'A\u00c1', '\u00a2\u00ca'],
  ['\u1ea6', 'A\u00c0', '\u00a2\u00c7'],
  ['\u1ea8', 'A\u00c5', '\u00a2\u00c8'],
  ['\u1eaa', 'A\u00c3', '\u00a2\u00c9'],
  ['\u1eac', 'A\u00c4', '\u00a2\u00cb'],
  ['\u1eae', 'A\u00c9', '\u00a1\u00be'],
  ['\u1eb0', 'A\u00c8', '\u00a1\u00bb'],
  ['\u1eb2', 'A\u00da', '\u00a1\u00bc'],
  ['\u1eb4', 'A\u00dc', '\u00a1\u00bd'],
  ['\u1eb6', 'A\u00cb', '\u00a1\u00c6'],
  ['\u1eb8', 'E\u00cf', 'E\u00d1'],
  ['\u1eba', 'E\u00db', 'E\u00ce'],
  ['\u1ebc', 'E\u00d5', 'E\u00cf'],
  ['\u1ebe', 'E\u00c1', '\u00a3\u00d5'],
  ['\u1ec0', 'E\u00c0', '\u00a3\u00d2'],
  ['\u1ec2', 'E\u00c5', '\u00a3\u00d3'],
  ['\u1ec4', 'E\u00c3', '\u00a3\u00d4'],
  ['\u1ec6', 'E\u00c4', '\u00a3\u00d6'],
  ['\u1ec8', '\u00c6', 'I\u00d8'],
  ['\u1eca', '\u00d2', 'I\u00de'],
  ['\u1ecc', 'O\u00cf', 'O\u00e4'],
  ['\u1ece', 'O\u00db', 'O\u00e1'],
  ['\u1ed0', 'O\u00c1', '\u00a4\u00e8'],
  ['\u1ed2', 'O\u00c0', '\u00a4\u00e5'],
  ['\u1ed4', 'O\u00c5', '\u00a4\u00e6'],
  ['\u1ed6', 'O\u00c3', '\u00a4\u00e7'],
  ['\u1ed8', 'O\u00c4', '\u00a4\u00e9'],
  ['\u1eda', '\u00d4\u00d9', '\u00a5\u00ed'],
  ['\u1edc', '\u00d4\u00d8', '\u00a5\u00ea'],
  ['\u1ede', '\u00d4\u00db', '\u00a5\u00eb'],
  ['\u1ee0', '\u00d4\u00d5', '\u00a5\u00ec'],
  ['\u1ee2', '\u00d4\u00cf', '\u00a5\u00ee'],
  ['\u1ee4', 'U\u00cf', 'U\u00f4'],
  ['\u1ee6', 'U\u00db', 'U\u00f1'],
  ['\u1ee8', '\u00d6\u00d9', '\u00a6\u00f8'],
  ['\u1eea', '\u00d6\u00d8', '\u00a6\u00f5'],
  ['\u1eec', '\u00d6\u00db', '\u00a6\u00f6'],
  ['\u1eee', '\u00d6\u00d5', '\u00a6\u00f7'],
  ['\u1ef0', '\u00d6\u00cf', '\u00a6\u00f9'],
  ['\u1ef2', 'Y\u00d8', 'Y\u00fa'],
  ['\u1ef4', '\u00ce', 'Y\u00fe'],
  ['\u1ef6', 'Y\u00db', 'Y\u00fb'],
  ['\u1ef8', 'Y\u00d5', 'Y\u00fc'],
  ['\u1ea1', 'a\u00ef', '\u00b9'],
  ['\u1ea3', 'a\u00fb', '\u00b6'],
  ['\u1ea5', 'a\u00e1', '\u00ca'],
  ['\u1ea7', 'a\u00e0', '\u00c7'],
  ['\u1ea9', 'a\u00e5', '\u00c8'],
  ['\u1eab', 'a\u00e3', '\u00c9'],
  ['\u1ead', 'a\u00e4', '\u00cb'],
  ['\u1eaf', 'a\u00e9', '\u00be'],
  ['\u1eb1', 'a\u00e8', '\u00bb'],
  ['\u1eb3', 'a\u00fa', '\u00bc'],
  ['\u1eb5', 'a\u00fc', '\u00bd'],
  ['\u1eb7', 'a\u00eb', '\u00c6'],
  ['\u1eb9', 'e\u00ef', '\u00d1'],
  ['\u1ebb', 'e\u00fb', '\u00ce'],
  ['\u1ebd', 'e\u00f5', '\u00cf'],
  ['\u1ebf', 'e\u00e1', '\u00d5'],
  ['\u1ec1', 'e\u00e0', '\u00d2'],
  ['\u1ec3', 'e\u00e5', '\u00d3'],
  ['\u1ec5', 'e\u00e3', '\u00d4'],
  ['\u1ec7', 'e\u00e4', '\u00d6'],
  ['\u1ec9', '\u00e6', '\u00d8'],
  ['\u1ecb', '\u00f2', '\u00de'],
  ['\u1ecd', 'o\u00ef', '\u00e4'],
  ['\u1ecf', 'o\u00fb', '\u00e1'],
  ['\u1ed1', 'o\u00e1', '\u00e8'],
  ['\u1ed3', 'o\u00e0', '\u00e5'],
  ['\u1ed5', 'o\u00e5', '\u00e6'],
  ['\u1ed7', 'o\u00e3', '\u00e7'],
  ['\u1ed9', 'o\u00e4', '\u00e9'],
  ['\u1edb', '\u00f4\u00f9', '\u00ed'],
  ['\u1edd', '\u00f4\u00f8', '\u00ea'],
  ['\u1edf', '\u00f4\u00fb', '\u00eb'],
  ['\u1ee1', '\u00f4\u00f5', '\u00ec'],
  ['\u1ee3', '\u00f4\u00ef', '\u00ee'],
  ['\u1ee5', 'u\u00ef', '\u00f4'],
  ['\u1ee7', 'u\u00fb', '\u00f1'],
  ['\u1ee9', '\u00f6\u00f9', '\u00f8'],
  ['\u1eeb', '\u00f6\u00f8', '\u00f5'],
  ['\u1eed', '\u00f6\u00fb', '\u00f6'],
  ['\u1eef', '\u00f6\u00f5', '\u00f7'],
  ['\u1ef1', '\u00f6\u00ef', '\u00f9'],
  ['\u1ef3', 'y\u00f8', '\u00fa'],
  ['\u1ef5', '\u00ee', '\u00fe'],
  ['\u1ef7', 'y\u00fb', '\u00fb'],
  ['\u1ef9', 'y\u00f5', '\u00fc']
]

const reverse = (col: 1 | 2) => {
  const m = new Map<string, string>()
  for (const r of ROWS) if (!m.has(r[col])) m.set(r[col], r[0])
  return m
}

// Longest-match-first replace; chars with no mapping pass through.
function convert(text: string, map: Map<string, string>): string {
  const max = Math.max(...[...map.keys()].map((k) => k.length))
  let out = ''
  for (let i = 0; i < text.length; ) {
    let hit = ''
    for (let n = Math.min(max, text.length - i); n > 0; n--) {
      const h = map.get(text.substr(i, n))
      if (h) { out += h; i += n; hit = h; break }
    }
    if (!hit) out += text[i++]
  }
  return out
}

const VNI = reverse(1)
const TCVN3 = reverse(2)

export const vniToUnicode = (text: string) => convert(text, VNI).normalize('NFC')
export const tcvn3ToUnicode = (text: string) => convert(text, TCVN3).normalize('NFC')

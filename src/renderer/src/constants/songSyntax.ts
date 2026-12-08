import { t, tk } from '../i18n'

export const NEW_SONG_TEMPLATE = `# Tên bài hát
## Author: Tác giả
## Key: G
## Songbook: Thánh Ca 1
## Order: Verse 1, Chorus, Verse 2, Chorus

[Verse 1]
Lời khúc 1…

[Chorus]
Lời điệp khúc…

[Verse 2]
Lời khúc 2…
`

// Short reference shown next to the song editor.
// The meaning is an accessor, so it follows the UI language when read.
const row = (code: string, vi: string): [string, string] => Object.defineProperty([code, ''] as [string, string], 1, { get: () => t(vi), enumerable: true })
export const SYNTAX_HELP: [string, string][] = [
  row('# Tên bài', tk('Tiêu đề')),
  row('## Author: …', tk('Tác giả')),
  row('## Key: G', tk('Giọng')),
  row('## Songbook: Thánh Ca 123', tk('Sách & số bài (có thể nhiều dòng)')),
  row('## Copyright: …  /  ## CCLI: …', tk('Bản quyền')),
  row('## Order: Verse 1, Chorus, …', tk('Thứ tự hát — mỗi đoạn chỉ viết một lần')),
  row('[Verse 1]  [Chorus]  [Bridge]', tk('Tên đoạn (cũng nhận: Điệp khúc, Câu nối, Intro, Tag…)')),
  row('---', tk('Dòng này tách lời dịch (song ngữ) phía dưới'))
]

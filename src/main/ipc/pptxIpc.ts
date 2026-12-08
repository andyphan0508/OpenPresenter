import { app, dialog, ipcMain } from 'electron'
import crypto from 'crypto'
import fs from 'fs'
import JSZip from 'jszip'
import path from 'path'
import { tm } from '../i18n'
import { parsePptx } from '../services/pptx/parsePptx'

const MAX_BYTES = 200 * 1024 * 1024

// Pick a .pptx, extract its text/notes and write referenced images to userData/media (never data URLs).
export function registerPptxIpc(): void {
  ipcMain.handle('pptx:open', async () => {
    const res = await dialog.showOpenDialog({ filters: [{ name: 'PowerPoint', extensions: ['pptx', 'ppt'] }], properties: ['openFile'] })
    if (res.canceled || !res.filePaths[0]) return null
    const file = res.filePaths[0]
    try {
      if (/\.ppt$/i.test(file)) return { ok: false, error: tm('Chỉ hỗ trợ .pptx. Trong PowerPoint hãy chọn Lưu thành (Save As) → .pptx rồi nhập lại.') }
      if (fs.statSync(file).size > MAX_BYTES) return { ok: false, error: tm('File quá lớn (tối đa 200 MB)') }
      const buf = fs.readFileSync(file)
      const { slides } = await parsePptx(buf)
      const dir = path.join(app.getPath('userData'), 'media', `pptx-${crypto.createHash('sha1').update(buf).digest('hex').slice(0, 10)}`)
      const zip = await JSZip.loadAsync(buf)
      const written = new Map<string, string>()
      const extract = async (zipPath: string) => {
        if (!written.has(zipPath)) {
          const out = path.join(dir, path.basename(zipPath))
          fs.mkdirSync(dir, { recursive: true })
          fs.writeFileSync(out, await zip.file(zipPath)!.async('nodebuffer'))
          written.set(zipPath, out)
        }
        return written.get(zipPath)!
      }
      const out = []
      for (const s of slides) out.push({ text: s.text, notes: s.notes, images: await Promise.all(s.images.map(extract)) })
      return { ok: true, name: path.basename(file).replace(/\.pptx$/i, ''), slides: out }
    } catch (e) {
      return { ok: false, error: tm('Không đọc được file PowerPoint: {err}', { err: (e as Error).message }) }
    }
  })
}

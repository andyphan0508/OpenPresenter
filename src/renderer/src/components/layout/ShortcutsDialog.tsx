import { t, tk } from '../../i18n'
import { Kbd } from '../ui/Kbd'
import { Modal } from '../ui/Modal'

const SHORTCUTS: [string, string][] = [
  ['→  ↓  Space  PageDown', tk('Slide kế tiếp')],
  ['←  ↑  PageUp', tk('Slide trước')],
  [tk('Bấm vào slide'), tk('Chiếu ngay slide đó')],
  [tk('Bấm đúp vào slide'), tk('Mở slide trong chế độ Soạn thảo')],
  ['F1  /  Esc', tk('Xóa hết (màn hình đen)')],
  ['F2', tk('Xóa chữ (giữ nền)')],
  ['F3', tk('Xóa nền / media')],
  ['F4', tk('Xóa props (logo…)')],
  ['F5', tk('Xóa tin nhắn')],
  ['F6', tk('Logo (toàn màn hình, chọn trong Cài đặt)')],
  ['A … Z', tk('Chiếu slide gắn phím đó (trong bài đang chiếu)')],
  [tk('Số') + '  Enter', tk('Chiếu slide số đó (vd 1 2 Enter → slide 12)')],
  ['⌘  ' + tk('bấm slide'), tk('Chọn / bỏ chọn nhiều slide (không chiếu)')],
  ['⇧  ' + tk('bấm slide'), tk('Chọn một dải slide')],
  ['⌘A', tk('Chọn tất cả slide của buổi nhóm')],
  ['Delete', tk('Xóa các slide đang chọn')],
  ['Esc', tk('Bỏ chọn (khi đang chọn nhiều slide)')],
  ['⌘Z  /  ⇧⌘Z', tk('Hoàn tác / Làm lại')],
  ['⌘F', tk('Tìm & thay thế')]
]

export function ShortcutsDialog({ onClose }: { onClose: () => void }) {
  return (
    <Modal title={t('Phím tắt bàn phím')} onClose={onClose} width="w-[460px]">
      <ul className="divide-y divide-line">
        {SHORTCUTS.map(([keys, action]) => (
          <li key={keys} className="flex items-center justify-between py-2">
            <span className="flex gap-1">
              {keys.split('  ').map((k) => (
                <Kbd key={k}>{t(k)}</Kbd>
              ))}
            </span>
            <span className="text-fg-2">{t(action)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-muted">{t('F1–F5 hoạt động cả khi đang gõ chữ, để luôn có thể tắt màn hình kịp thời.')}</p>
    </Modal>
  )
}

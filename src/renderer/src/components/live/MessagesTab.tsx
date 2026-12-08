import { t, tk } from '../../i18n'
import { Plus, Trash } from '@phosphor-icons/react'
import { useStore } from '../../store'
import type { Message } from '../../types'
import { Button } from '../ui/Button'
import { IconButton } from '../ui/IconButton'
import { commitStep } from '../../store/history'

const TARGETS: { id: Message['target']; label: string }[] = [
  { id: 'audience', label: tk('Khán phòng') },
  { id: 'stage', label: tk('Sân khấu') },
  { id: 'both', label: tk('Cả hai') }
]

// Messages: text overlays for the audience and/or stage. "{timer}" shows a linked timer.
export function MessagesTab() {
  const messages = useStore((s) => s.messages)
  const timers = useStore((s) => s.timers)
  const activeId = useStore((s) => s.activeMessageId)
  const { addMessage, updateMessage, deleteMessage, setActiveMessage } = useStore.getState()

  return (
    <div className="space-y-2 p-3">
      <p className="text-2xs text-muted">
        {t('Gõ {timer} để chèn đồng hồ đếm ngược, ví dụ “Buổi nhóm bắt đầu sau {timer}”.', { timer: '{timer}' })}
      </p>
      {messages.map((m) => {
        const live = m.id === activeId
        return (
          <div key={m.id} className={`space-y-2 rounded-md border p-2.5 ${live ? 'border-live bg-live/10' : 'border-line bg-surface'}`}>
            <textarea aria-label={t('Nội dung tin nhắn')} rows={2} value={m.text} onChange={(e) => updateMessage(m.id, { text: e.target.value })} className="input resize-none" />
            <div className="flex items-center gap-1.5">
              <select aria-label={t('Hiện ở')} value={m.target} onChange={(e) => updateMessage(m.id, { target: e.target.value as Message['target'] })} className="input h-7 flex-1 py-0 text-xs">
                {TARGETS.map((tg) => (
                  <option key={tg.id} value={tg.id}>{t(tg.label)}</option>
                ))}
              </select>
              <select aria-label={t('Gắn hẹn giờ')} value={m.timerId ?? ''} onChange={(e) => updateMessage(m.id, { timerId: e.target.value || undefined })} className="input h-7 flex-1 py-0 text-xs">
                <option value="">{t('Không hẹn giờ')}</option>
                {timers.map((tm) => (
                  <option key={tm.id} value={tm.id}>{tm.name}</option>
                ))}
              </select>
              <IconButton size="sm" tone="danger" label={t('Xóa tin nhắn này')} icon={<Trash size={13} />} onClick={() => { commitStep(); deleteMessage(m.id); useStore.getState().showToast(t('Đã xóa tin nhắn'), true) }} />
            </div>
            <Button size="sm" variant={live ? 'live' : 'secondary'} className="w-full" onClick={() => setActiveMessage(live ? null : m.id)}>
              {live ? t('Đang hiện — bấm để ẩn (F5)') : t('Hiện tin nhắn')}
            </Button>
          </div>
        )
      })}
      <Button size="sm" variant="ghost" icon={<Plus size={13} />} onClick={addMessage}>
        {t('Thêm tin nhắn')}
      </Button>
    </div>
  )
}

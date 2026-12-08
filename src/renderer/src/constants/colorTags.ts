import { t } from '../i18n'

// Color palette shared by slide colors and media-bin color tags (ProPresenter-style colored dots).
// Names are getters so they follow the UI language at read time. Names are defaults; the media bin can rename tags (settings.colorTagNames).
export const COLOR_TAGS = [
  { id: 'red', color: '#ef4444', get name() { return t('Đỏ') } },
  { id: 'orange', color: '#f97316', get name() { return t('Sôi động') } },
  { id: 'yellow', color: '#eab308', get name() { return t('Vàng') } },
  { id: 'green', color: '#22c55e', get name() { return t('Thiên nhiên') } },
  { id: 'blue', color: '#3b82f6', get name() { return t('Xanh dương') } },
  { id: 'purple', color: '#a855f7', get name() { return t('Tím') } },
  { id: 'pink', color: '#ec4899', get name() { return t('Hồng') } },
  { id: 'gray', color: '#6b7280', get name() { return t('Nhẹ nhàng') } }
] as const

export type ColorTagId = (typeof COLOR_TAGS)[number]['id']

export const colorTag = (id?: string) => COLOR_TAGS.find((t) => t.id === id)

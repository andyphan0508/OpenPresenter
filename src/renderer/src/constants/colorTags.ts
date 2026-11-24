// Color palette shared by slide colors and media-bin color tags (ProPresenter-style colored dots).
// Names are defaults; the media bin can rename tags (settings.colorTagNames).
export const COLOR_TAGS = [
  { id: 'red', color: '#ef4444', name: 'Đỏ' },
  { id: 'orange', color: '#f97316', name: 'Sôi động' },
  { id: 'yellow', color: '#eab308', name: 'Vàng' },
  { id: 'green', color: '#22c55e', name: 'Thiên nhiên' },
  { id: 'blue', color: '#3b82f6', name: 'Xanh dương' },
  { id: 'purple', color: '#a855f7', name: 'Tím' },
  { id: 'pink', color: '#ec4899', name: 'Hồng' },
  { id: 'gray', color: '#6b7280', name: 'Nhẹ nhàng' }
] as const

export type ColorTagId = (typeof COLOR_TAGS)[number]['id']

export const colorTag = (id?: string) => COLOR_TAGS.find((t) => t.id === id)

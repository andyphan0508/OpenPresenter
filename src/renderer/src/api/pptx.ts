import type { PptxResult } from '../../../preload'

// Native file dialog + parse in main. null = cancelled.
export const openPptx = (): Promise<PptxResult | null> => window.api.pptx.open()

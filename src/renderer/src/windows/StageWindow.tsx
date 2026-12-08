import { useEffect, useState } from 'react'
import { subscribeStage } from '../api/display'
import { CloseDisplayButton } from '../components/output/CloseDisplayButton'
import { StageScreen } from '../components/stage/StageScreen'
import { setLanguage } from '../i18n'
import type { StagePayload } from '../types'

export function StageWindow() {
  const [data, setData] = useState<StagePayload>({ current: null, next: null, message: null, timers: [] })
  useEffect(() => subscribeStage(setData), [])
  setLanguage(data.language ?? 'vi') // no store here; the payload carries the language, and each payload re-renders
  return (
    <>
      <StageScreen data={data} />
      <CloseDisplayButton kind="stage" />
    </>
  )
}

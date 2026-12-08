import { useEffect, useState } from 'react'
import { subscribeOutput } from '../api/display'
import { CloseDisplayButton } from '../components/output/CloseDisplayButton'
import { OutputScreen } from '../components/output/OutputScreen'
import { ALL_LAYERS_ON, DEFAULT_OUTPUT_SETTINGS } from '../constants/defaults'
import { keyBackground } from '../helpers/keyer'
import type { OutputPayload } from '../types'

const EMPTY: OutputPayload = {
  slide: null, media: null, clock: null, props: [], message: null, timers: [],
  layers: ALL_LAYERS_ON, settings: DEFAULT_OUTPUT_SETTINGS, themes: []
}

// ?view=output (audience screen), ?view=keyer&key=<mode> (hidden Blackmagic feed) or ?view=stream (hidden livestream / recording feed, opaque).
const params = new URLSearchParams(window.location.search)
const view = params.get('view')
const kind = view === 'keyer' || view === 'stream' ? view : 'output'
const background = kind === 'keyer' ? keyBackground(params.get('key')) : undefined

export function OutputWindow() {
  const [payload, setPayload] = useState<OutputPayload>(EMPTY)
  useEffect(() => subscribeOutput(setPayload, kind), [])
  return (
    <>
      <OutputScreen payload={payload} keyBackground={background} />
      {kind === 'output' && <CloseDisplayButton kind="output" />}
    </>
  )
}

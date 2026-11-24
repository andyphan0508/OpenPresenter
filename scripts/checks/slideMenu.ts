import assert from 'node:assert/strict'
import { addCue, withoutCues } from '../../src/renderer/src/helpers/cues'
import type { Slide, SlideCue } from '../../src/renderer/src/types'

export function checkSlideMenu(): void {
  const a: SlideCue = { type: 'media', mediaId: 'm1' }
  let cues = addCue(undefined, a)
  cues = addCue(cues, { type: 'media', mediaId: 'm1' })
  assert.equal(cues.length, 1, 'same media cue replaces')
  cues = addCue(cues, { type: 'media', mediaId: 'm2' })
  cues = addCue(cues, { type: 'clear', what: 'props' })
  cues = addCue(cues, { type: 'clear', what: 'props' })
  cues = addCue(cues, { type: 'clear', what: 'media' })
  cues = addCue(cues, { type: 'timer', timerId: 't' })
  cues = addCue(cues, { type: 'message', messageId: 'x' })
  assert.equal(cues.length, 6)
  assert.equal(withoutCues({ cues } as Slide).cues, undefined)
}

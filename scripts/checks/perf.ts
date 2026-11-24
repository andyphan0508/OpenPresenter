import assert from 'node:assert/strict'
import { posterTime, posterTimes } from '../../src/renderer/src/helpers/videoPoster'

// Poster frame choice: 1 s in, or 10% of short clips; 0 when the duration is unknown.
export function checkPerf(): void {
  assert.equal(posterTime(60), 1)
  assert.equal(posterTime(5), 0.5)
  assert.equal(posterTime(NaN), 0)
  assert.equal(posterTime(Infinity), 0)
  assert.equal(posterTime(0), 0)
  // Dark first frame → later tries at 25% / 50%; short or unknown clips get one try (never a seek to 0).
  assert.deepEqual(posterTimes(60), [1, 15, 30])
  assert.deepEqual(posterTimes(3), [0.30000000000000004])
  assert.deepEqual(posterTimes(NaN), [0.01])
}

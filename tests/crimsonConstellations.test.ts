import assert from 'node:assert/strict'
import test from 'node:test'
import { CONSTELLATIONS, packConstellations } from '../src/scenes/crimson-horizon/constellations.ts'

test('every constellation star sits above the ridges and clear of the sun', () => {
  for (const figure of CONSTELLATIONS) {
    for (const [x, y] of figure.stars) {
      assert.ok(y >= 0.18 && y <= 0.31, `star ${x}, ${y} outside the open sky`)
      assert.ok(Math.hypot(x, y - 0.03) > 0.18, `star ${x}, ${y} too close to the sun`)
    }
    for (const [a, b] of figure.lines) assert.ok(a !== b && figure.stars[a] && figure.stars[b])
  }
})

test('packing keeps lines in order, each drawing within its figure share of the progress', () => {
  const packed = packConstellations()
  const lines = CONSTELLATIONS.reduce((n, figure) => n + figure.lines.length, 0)
  assert.equal(packed.lineCount, lines)
  assert.equal(packed.starCount, CONSTELLATIONS.reduce((n, figure) => n + figure.stars.length, 0))
  const [first] = CONSTELLATIONS
  assert.deepEqual(Array.from(packed.lines.subarray(0, 4)), [...first.stars[0], ...first.stars[1]].map(Math.fround))
  // The first figure's lines split the progress evenly and end at 1.
  assert.deepEqual(Array.from(packed.windows.subarray(0, 10)), [0, 0.2, 0.2, 0.4, 0.4, 0.6, 0.6, 0.8, 0.8, 1].map(Math.fround))
})

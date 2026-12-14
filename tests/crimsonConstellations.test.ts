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

test('packing keeps the figures and their lines in drawing order', () => {
  const packed = packConstellations()
  const lines = CONSTELLATIONS.reduce((n, figure) => n + figure.lines.length, 0)
  assert.equal(packed.lineCount, lines)
  assert.equal(packed.starCount, CONSTELLATIONS.reduce((n, figure) => n + figure.stars.length, 0))
  const [first] = CONSTELLATIONS
  assert.deepEqual(Array.from(packed.lines.subarray(0, 4)), [...first.stars[0], ...first.stars[1]].map(Math.fround))
  const [, second] = CONSTELLATIONS
  assert.deepEqual(Array.from(packed.lines.subarray(first.lines.length * 4, first.lines.length * 4 + 4)),
    [...second.stars[0], ...second.stars[1]].map(Math.fround))
})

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
  let starIndex = 0, lineIndex = 0
  for (const { stars, lines } of CONSTELLATIONS) {
    assert.equal(lines.length, 4)
    assert.equal(stars.length, 5)
    for (const [i, [x, y, light]] of stars.entries()) {
      assert.ok(light > 0 && light <= 1)
      assert.deepEqual(Array.from(packed.stars.subarray(starIndex, starIndex + 4)), [x,y,light,i].map(Math.fround))
      starIndex += 4
    }
    for (const [a,b] of lines) {
      const expected = [...stars[a].slice(0,2), ...stars[b].slice(0,2)]
      assert.deepEqual(Array.from(packed.lines.subarray(lineIndex, lineIndex + 4)), expected.map(Math.fround))
      lineIndex += 4
    }
  }
})

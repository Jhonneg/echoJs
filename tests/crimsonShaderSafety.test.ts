import test from 'node:test'
import assert from 'node:assert/strict'
import { terrainFragment } from '../src/scenes/crimson-horizon/material.ts'

// pow() of a negative number is NaN on GPUs. The bank value (vFeatures.z) is 0 on the valley floor
// and interpolation can dip just below it, which drew dark dotted lines along the floor's edges.
// Every pow() in the terrain shader must take an input that can't be negative.
const NON_NEGATIVE = new Set(['channelDistance / .18']) // channelDistance is an abs()

test('Crimson terrain shader: every pow() input is clamped or non-negative', () => {
  const code = terrainFragment.replace(/\/\/.*$/gm, '') // ignore comments
  const calls = [...code.matchAll(/pow\(([^,]+),/g)].map(m => m[1].trim())
  assert.ok(calls.length >= 3, `found ${calls.length} pow() calls`)
  for (const input of calls) assert.ok(input.startsWith('max(') || NON_NEGATIVE.has(input), `unguarded pow(${input}, …)`)
  assert.ok(!/pow\(vFeatures\.z/.test(code), 'the bank value is never raised to a power unclamped')
})

test('rock on the near slopes stays continuous where the valley phase wraps', () => {
  const start = terrainFragment.indexOf('float rockLight('), body = terrainFragment.slice(start, terrainFragment.indexOf('\n}', start))
  // Along the valley the noise has to repeat after the same whole number of cells it has per turn.
  const lookups = [...body.matchAll(/rockNoise\(vec2\(.+?, ([\d.]+)\*along\), ([\d.]+)\)/g)]
  assert.equal(lookups.length, body.split('rockNoise(').length - 1, 'every lookup is checked')
  assert.ok(lookups.length >= 4)
  for (const [, cells, turn] of lookups) {
    assert.equal(cells, turn)
    assert.ok(Number.isInteger(Number(cells)))
  }
  assert.equal(body.replace(/[\d.]+\*along/g, '').match(/\balong\b/g)?.length, 1, 'the phase is used nowhere else')
})

test('near slopes darken only the sun light, and floor lines leave the veins alone', () => {
  assert.match(terrainFragment, /\* wrap\) \* slopeLight;/)
  assert.match(terrainFragment, /directional\)\)\*slopeLight;/)
  assert.doesNotMatch(terrainFragment, /(litContours|groundLight|rim) \*= ?(slopeLight|layers)/)
  assert.match(terrainFragment, /FLOOR_LINE_SIDE \* smoothstep\(6\., 8\.5, abs\(vWorld\.x\)\)/)
})

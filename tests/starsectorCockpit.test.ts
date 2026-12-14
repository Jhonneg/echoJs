import assert from 'node:assert/strict'
import test from 'node:test'
import { airframe, airframeLights, modelAirframe, type CockpitCall } from '../src/scenes/starsector/cockpit.ts'

// SC01: the Blender hull replaces the unlit triangles; everything that glows or reflects stays in code.
test('recording the cockpit calls leaves the airframe unchanged', () => {
  const calls: CockpitCall[] = []
  const recorded = airframe(call => calls.push(call))
  const plain = airframe()
  assert.deepEqual(recorded.positions, plain.positions)
  assert.deepEqual(recorded.finishes, plain.finishes)
  assert.ok(calls.some(call => call.kind === 'beam'))
  assert.ok(calls.some(call => call.kind === 'plate' && call.part === 'stripe' && call.lamp > 0))
})

test('the code lights are exactly the glowing and glass triangles, in order', () => {
  const frame = airframe()
  const lights = airframeLights(frame)
  const expected: number[] = []
  for (let v = 0; v < frame.finishes.length / 4; v++) if (frame.finishes[v * 4 + 3] !== 0) expected.push(v)
  assert.equal(lights.positions.length / 3, expected.length)
  assert.equal(expected.length % 3, 0)
  expected.forEach((v, i) => {
    for (let k = 0; k < 3; k++) assert.equal(lights.positions[i * 3 + k], frame.positions[v * 3 + k])
    for (let k = 0; k < 4; k++) assert.equal(lights.finishes[i * 4 + k], frame.finishes[v * 4 + k])
  })
  // Each triangle shares one lamp value, so a split never leaves half a triangle behind.
  for (let v = 0; v < frame.finishes.length / 4; v += 3) {
    const lamp = frame.finishes[v * 4 + 3]
    assert.equal(frame.finishes[(v + 1) * 4 + 3], lamp)
    assert.equal(frame.finishes[(v + 2) * 4 + 3], lamp)
  }
})

test('the model hull is unrolled as lamp-0 triangles in front of the code lights', () => {
  const attribute = (values: number[]) => ({
    getX: (i: number) => values[i * 3], getY: (i: number) => values[i * 3 + 1], getZ: (i: number) => values[i * 3 + 2],
  })
  const position = attribute([0, 0, -1, 1, 0, -1, 0, 1, -1, 1, 1, -1])
  const color = attribute([0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.25, 0.5, 0.75])
  const lights = airframeLights(airframe())
  const joined = modelAirframe(position, color, [0, 1, 2, 2, 1, 3], lights)
  assert.deepEqual(Array.from(joined.positions.subarray(9, 18)), [0, 1, -1, 1, 0, -1, 1, 1, -1])
  assert.deepEqual(Array.from(joined.finishes.subarray(12, 24)).map(n => Math.round(n * 100) / 100),
    [0.7, 0.8, 0.9, 0, 0.4, 0.5, 0.6, 0, 0.25, 0.5, 0.75, 0])
  assert.deepEqual(joined.positions.subarray(18), lights.positions)
  assert.deepEqual(joined.finishes.subarray(24), lights.finishes)
})

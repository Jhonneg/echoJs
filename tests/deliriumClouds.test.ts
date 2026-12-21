import assert from 'node:assert/strict'
import test from 'node:test'
import { RepeatWrapping } from 'three'
import { cloudNoise, writeCloudDrift } from '../src/scenes/delirium/environment.ts'

test('the fine wisps overtake the cloud bank and reduced motion restores the original density field', () => {
  const offsets = new Float32Array(12)
  writeCloudDrift(offsets, 10)
  // Account for the spatial frequency of each noise layer in the shader.
  const travel = [1, 2.13, 4.39, 9.14].map((scale, i) => offsets[3 * i] / scale)
  assert.ok(travel[0] > 0)
  for (let i = 1; i < travel.length; i++) assert.ok(travel[i] > travel[i - 1])
  writeCloudDrift(offsets, 0)
  assert.ok(offsets.every(value => value === 0))
})

test('offsets stay continuous on the repeating volume through long sessions', () => {
  const texture = cloudNoise()
  for (const wrap of [texture.wrapS, texture.wrapT, texture.wrapR]) assert.equal(wrap, RepeatWrapping)
  const rate = new Float32Array(12), before = new Float32Array(12), after = new Float32Array(12)
  writeCloudDrift(rate, 1)
  for (const [axis, velocity] of rate.entries()) {
    const wrapTime = 1 / Math.abs(velocity)
    writeCloudDrift(before, wrapTime - .025)
    writeCloudDrift(after, wrapTime + .025)
    assert.ok(Math.abs(before[axis]) < 1 && Math.abs(after[axis]) < .001)
    const step = after[axis] - before[axis]
    assert.ok(Math.abs(step - Math.round(step) - velocity * .05) < 1e-7)
  }
})

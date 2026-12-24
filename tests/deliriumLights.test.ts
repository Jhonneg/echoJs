import assert from 'node:assert/strict'
import test from 'node:test'
import { createMusicFeatureStore, type MusicFeaturesV1 } from '../src/audio/musicFeatures.ts'
import { createBayLights, updateBayLights } from '../src/scenes/delirium/lighting.ts'

const empty = createMusicFeatureStore().reader.read()
const active: MusicFeaturesV1 = {
  ...empty, status: 'active', session: 1, updatedAtSeconds: 10,
  energy: { ...empty.energy, low: .14, mid: .14, high: .14, overall: .24 },
}

test('bass, mids and treble light only their own part of the harbour', () => {
  for (const [i, band] of ['low', 'mid', 'high'].entries()) {
    const lights = createBayLights()
    const tone = { ...active, energy: { ...empty.energy, [band]: .14 } }
    updateBayLights(lights, tone, 10, .05, 1, false)
    assert.ok(lights.levels[i] > .1 && lights.levels[i] < .6)
    assert.equal(lights.levels.filter(value => value > 0).length, 1)
  }
})

test('stale, silent and inactive frames release to ambient without holding old notes', () => {
  for (const quiet of [{ ...active, updatedAtSeconds: 9.74 }, { ...active, energy: empty.energy },
    { ...active, session: 2, status: 'inactive' as const }]) {
    const lights = createBayLights()
    updateBayLights(lights, active, 10, .1, 1, false)
    const peak = lights.levels.slice()
    updateBayLights(lights, quiet, 10, .05, 1, false)
    assert.ok(lights.levels.every((value, i) => value > 0 && value < peak[i]))
    for (let i = 0; i < 140; i++) updateBayLights(lights, quiet, 10, .1, 1, false)
    assert.deepEqual([...lights.levels], [0, 0, 0])
    assert.deepEqual([...lights.arc], [0, 0])
    assert.deepEqual([...lights.atmosphere], [0, 0, 0])
  }
})

test('a new source, reduced motion or disabled reactivity clears all bay lighting immediately', () => {
  const lights = createBayLights()
  for (const [session, gain, reduced] of [[2, 1, false], [1, 1, true], [1, 0, false]] as const) {
    updateBayLights(lights, active, 10, .1, 1, false)
    assert.ok(lights.levels.every(value => value > 0))
    assert.ok(lights.arc.every(value => value > 0))
    assert.ok(lights.atmosphere.every(value => value > 0))
    updateBayLights(lights, { ...active, session }, 10, 0, gain, reduced)
    assert.deepEqual([...lights.levels], [0, 0, 0])
    assert.deepEqual([...lights.arc], [0, 0])
    assert.deepEqual([...lights.atmosphere], [0, 0, 0])
  }
})

test('bay lighting is bounded and follows elapsed time across frame rates', () => {
  function run(fps: number) {
    const lights = createBayLights()
    for (let i = 0; i < fps / 5; i++) updateBayLights(lights, active, 10 + i / fps, 1 / fps, .5, false)
    return [...lights.levels, ...lights.arc, ...lights.atmosphere]
  }
  const slow = run(30), fast = run(120)
  assert.ok(slow.every((v, i) => v > 0 && v <= .5 && Math.abs(v - fast[i]) < 1e-6))
  const lights = createBayLights()
  const invalid = { ...active, energy: { ...active.energy, low: NaN, mid: -1, high: 10 } }
  updateBayLights(lights, invalid, 10, 5, 2, false)
  assert.equal(lights.levels[0] + lights.levels[1], 0)
  assert.ok(lights.levels[2] > 0 && lights.levels[2] < 1)
  assert.equal(lights.atmosphere[0] + lights.atmosphere[1], 0)
  assert.ok(lights.atmosphere[2] > 0 && lights.atmosphere[2] < 1)
})

test('the arc attacks faster than the waterfront while sustained energy builds a slower halo', () => {
  const lights = createBayLights()
  const bass = { ...active, energy: { ...empty.energy, low: .14, overall: .14 } }
  updateBayLights(lights, bass, 10, .05, 1, false)
  const [pulse, glow] = lights.arc
  const target = .14 / (.12 + .88 * .14)
  assert.ok(Math.abs(pulse - target * (1 - Math.exp(-.05 / .04))) < 1e-6)
  assert.ok(Math.abs(lights.levels[0] - target * (1 - Math.exp(-.05 / .055))) < 1e-6)
  assert.ok(pulse > lights.levels[0] && glow > 0 && glow < .04)

  updateBayLights(lights, empty, 10, .05, 1, false)
  assert.ok(Math.abs(lights.arc[0] / pulse - Math.exp(-.05 / .28)) < 1e-6)

  for (const band of ['mid', 'high']) {
    const sustained = { ...active, energy: { ...empty.energy, [band]: .14, overall: .14 } }
    for (let i = 0; i < 30; i++) updateBayLights(lights, sustained, 10, .1, 1, false)
    assert.equal(lights.arc[0], 0)
    assert.ok(lights.arc[1] > .5 && lights.arc[1] < .6)
  }

  const peak = lights.arc[1]
  updateBayLights(lights, empty, 10, .1, 1, false)
  assert.ok(lights.arc[1] < peak && lights.arc[1] > .9 * peak)
})

test('atmospheric light builds independently for sustained bass, mids and highs and outlasts the city', () => {
  for (const [i, band] of ['low', 'mid', 'high'].entries()) {
    const lights = createBayLights()
    const tone = { ...active, energy: { ...empty.energy, [band]: .14 } }
    updateBayLights(lights, tone, 10, .05, 1, false)
    const light = lights.atmosphere
    assert.ok(light[i] > 0 && light[i] < .07 && light[i] < lights.levels[i])
    for (let step = 1; step <= 40; step++) {
      const now = 10 + step * .05
      updateBayLights(lights, { ...tone, updatedAtSeconds: now }, now, .05, 1, false)
    }
    assert.equal(light.filter(value => value > 0).length, 1)
    assert.ok(light[i] > .5 && light[i] < .6)
    const peak = light[i]
    for (let step = 1; step <= 10; step++) updateBayLights(lights, empty, 12 + step * .05, .05, 1, false)
    assert.ok(light[i] < peak && light[i] > peak * .5 && light[i] > lights.levels[i])
  }
})

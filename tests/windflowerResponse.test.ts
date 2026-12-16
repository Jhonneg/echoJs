import assert from 'node:assert/strict'
import test from 'node:test'
import { createLavenderResponse } from '../src/scenes/lavender-peaks/response.ts'
import { createWindflowerResponse, updateWindflowerResponse } from '../src/scenes/lavender-peaks/windflowerResponse.ts'

function fixture(hz = 60) {
  const response = createLavenderResponse()
  response.session = 1
  response.fresh = true
  const state = createWindflowerResponse()
  function run(frames: number, gain = 1, reduced = false) {
    for (let i = 0; i < frames; i++) updateWindflowerResponse(state, response, 1 / hz, gain, reduced)
    return state
  }
  return { state, response, run }
}

test('each of the six bands reaches only its intended landscape effect', () => {
  for (let band = 0; band < 6; band++) {
    const { response, run } = fixture()
    response.ridges[band].target = .4
    const { gust, wave, mist, pollen } = run(36)
    assert.equal(gust > 0, band >= 4)
    assert.ok(wave.every(value => (value > 0) === (band >= 4)))
    assert.equal(mist > 0, band === 2 || band === 3)
    assert.equal(pollen > 0, band < 2)
  }
})

test('pollen ignores leakage but responds to a soft treble hit', () => {
  const { response, run } = fixture()
  response.ridges[0].target = .001
  assert.equal(run(30).pollen, 0)
  response.ridges[0].target = .04
  assert.ok(run(6).pollen > .4)
})

test('low and high attacks stir the meadow before mist builds, then release on stale input', () => {
  const { response, state, run } = fixture()
  for (const ridge of response.ridges) ridge.accent = 1
  run(5)
  assert.ok(state.gust > state.wave[1] && state.wave[1] > 0)
  assert.equal(state.wave.at(-1), 0)
  assert.ok(state.pollen > .25)
  assert.equal(state.mist, 0)
  for (const ridge of response.ridges) ridge.target = 1
  run(5)
  assert.ok(state.mist > 0 && state.mist < .2)
  run(300)
  for (const value of [...state.wave, state.pollen, state.mist])
    assert.ok(value > .95 && value <= 1)
  response.fresh = false
  run(600)
  assert.ok(Math.max(...state.wave, state.mist, state.pollen) < .001)
})

test('reduced motion, zero gain and session changes clear the extra movement', () => {
  const { response, state, run } = fixture()
  for (const ridge of response.ridges) ridge.target = .5
  const cleared = () => assert.deepEqual(state, { ...createWindflowerResponse(), session: response.session })
  run(30)
  run(1, 1, true)
  cleared()
  run(30)
  run(1, 0)
  cleared()
  run(30)
  response.session++
  response.fresh = false
  run(1)
  cleared()
})

test('the response stays consistent across display rates', () => {
  const results = [30, 60, 120].map(hz => {
    const { response, run } = fixture(hz)
    for (const ridge of response.ridges) ridge.target = .6
    return run(hz / 2)
  })
  for (const key of ['gust', 'mist', 'pollen'] as const) {
    const values = results.map(r => r[key])
    assert.ok(Math.max(...values) - Math.min(...values) < .01)
  }
  for (let i = 0; i < results[0].wave.length; i++) {
    const bends = results.map(r => r.wave[i])
    assert.ok(Math.max(...bends) - Math.min(...bends) < .01)
  }
})

test('a short kick travels across the slope without losing its peak', () => {
  for (const hz of [30, 60, 120]) {
    const { response, state, run } = fixture(hz)
    response.ridges[4].target = .6
    response.ridges[4].accent = .4
    response.ridges[3].target = .15
    run(hz / 10)
    const peak = state.gust
    assert.ok(peak > .8)
    response.ridges[4].target = response.ridges[4].accent = 0
    run(hz / 5)
    assert.ok(Math.abs(state.wave[4] - peak) < .001)
    assert.equal(state.wave.at(-1), 0)
    run(hz / 5)
    assert.ok(Math.abs(state.wave[state.wave.length - 1] - peak) < .001)
    assert.ok(state.gust < .06)
    assert.ok(state.mist > .32 && state.mist < .4)
  }
})

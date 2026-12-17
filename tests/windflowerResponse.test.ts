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
    const { gust, wave, mist, fireflyLift, horizon, silver, clusters } = run(36)
    assert.equal(gust > 0, band === 3)
    assert.ok(wave.every(value => (value > 0) === (band === 3)))
    assert.equal(mist > 0, band === 2 || band === 3)
    assert.equal(horizon > 0, band === 5)
    // Bass light comes only from the shared pulse, never from a ridge level.
    assert.equal(silver, 0)
    assert.equal(clusters > 0, band === 2)
    assert.equal(fireflyLift > 0, band < 2)
  }
})

test('firefly lift ignores leakage but responds to a soft treble hit', () => {
  const { response, run } = fixture()
  response.ridges[0].target = .001
  assert.equal(run(30).fireflyLift, 0)
  response.ridges[0].target = .04
  assert.ok(run(6).fireflyLift > .4)
})

test('mid and high attacks stir the meadow before mist builds, then release on stale input', () => {
  const { response, state, run } = fixture()
  for (const ridge of response.ridges) ridge.accent = 1
  run(5)
  assert.ok(state.gust > state.wave[1] && state.wave[1] > 0)
  assert.equal(state.wave.at(-1), 0)
  assert.ok(state.fireflyLift > .25)
  assert.equal(state.mist, 0)
  for (const ridge of response.ridges) ridge.target = 1
  run(5)
  assert.ok(state.mist > 0 && state.mist < .2)
  run(300)
  for (const value of [...state.wave, state.fireflyLift, state.mist])
    assert.ok(value > .95 && value <= 1)
  response.fresh = false
  run(600)
  assert.ok(Math.max(...state.wave, state.mist, state.fireflyLift, state.horizon, state.silver, state.clusters) < .001)
})

test('reduced motion, zero gain and session changes clear the extra movement', () => {
  const { response, state, run } = fixture()
  response.context.intensity = .45
  response.light.opening = response.lowPulse = 1
  for (const ridge of response.ridges) ridge.target = .5
  const cleared = () => assert.deepEqual(state, { ...createWindflowerResponse(), session: response.session })
  run(30)
  assert.ok(state.surge > 0 && state.push > 0)
  run(1, 1, true)
  cleared()
  run(30)
  run(1, 0)
  cleared()
  run(30)
  response.session++
  response.fresh = false
  // The shared pulse releases on its own after the music stops.
  response.pulse = .3
  run(1)
  assert.equal(state.silver, .3)
  response.fresh = true
  response.light.opening = response.lowPulse = 0
  response.pulse = 0
  for (const ridge of response.ridges) ridge.target = 0
  run(1)
  assert.deepEqual(state, { ...createWindflowerResponse(), session: response.session, elapsed: 1 / 60 })
})

test('the moon gates the faster motion and the camera eases back during a quiet hold', () => {
  const results = [30, 60, 120].map(hz => {
    const { response, state, run } = fixture(hz)
    response.context.intensity = .3
    response.bassBody = .65
    response.lowPulse = 1
    response.light.build = 1
    run(3 * hz)
    assert.equal(state.surge + state.push + state.gust, 0)
    response.light.opening = 1
    run(hz)
    assert.ok(state.surge > .55 && state.push > 0 && state.push < .12)
    run(6 * hz)
    const { surge, push } = state
    assert.ok(push > .45 && push < surge)
    response.bassBody = response.context.intensity = response.lowPulse = 0
    run(4 * hz)
    assert.ok(state.surge < .05 && state.push > state.surge && state.push < push)
    response.context.intensity = .8
    run(2 * hz)
    assert.ok(state.surge > .5)
    response.fresh = false
    run(25 * hz)
    assert.ok(state.surge < .001 && state.push < .001)
    return { surge, push }
  })
  for (const result of results) {
    assert.ok(Math.abs(result.surge - results[0].surge) < .001)
    assert.ok(Math.abs(result.push - results[0].push) < .002)
  }
})

test('a kick crosses the open meadow even over saturated low mids without adding light', () => {
  for (const hz of [30, 60, 120]) {
    const { response, state, run } = fixture(hz)
    response.light.opening = 1
    response.ridges[3].target = .8
    run(2 * hz)
    const baseline = state.gust
    response.lowPulse = 1
    run(hz / 10)
    const peak = state.gust
    assert.ok(peak > baseline + .45 && peak <= 1)
    assert.ok(Math.abs(state.wave[8] - baseline) < .001)
    response.lowPulse = 0
    run(hz / 5)
    assert.ok(Math.abs(state.wave[4] - peak) < .001)
    run(hz / 5)
    assert.ok(Math.abs(state.wave[8] - peak) < .001)
    assert.ok(state.gust < baseline + .04)
    assert.equal(state.silver, 0)
  }
})

test('the response stays consistent across display rates', () => {
  const results = [30, 60, 120].map(hz => {
    const { response, run } = fixture(hz)
    for (const ridge of response.ridges) ridge.target = .6
    return run(hz / 2)
  })
  for (const key of ['gust', 'mist', 'fireflyLift', 'horizon', 'silver', 'clusters'] as const) {
    const values = results.map(r => r[key])
    assert.ok(Math.max(...values) - Math.min(...values) < .01)
  }
  for (let i = 0; i < results[0].wave.length; i++) {
    const bends = results.map(r => r.wave[i])
    assert.ok(Math.max(...bends) - Math.min(...bends) < .01)
  }
})

test('a short low-mid accent travels across the slope without losing its peak', () => {
  for (const hz of [30, 60, 120]) {
    const { response, state, run } = fixture(hz)
    response.ridges[3].accent = .8
    response.ridges[3].target = .15
    run(hz / 10)
    const peak = state.gust
    assert.ok(peak > .8)
    response.ridges[3].target = response.ridges[3].accent = 0
    run(hz / 5)
    assert.ok(Math.abs(state.wave[4] - peak) < .001)
    assert.equal(state.wave.at(-1), 0)
    run(hz / 5)
    assert.ok(Math.abs(state.wave[state.wave.length - 1] - peak) < .001)
    assert.ok(state.gust < .06)
    assert.ok(state.mist > 0 && state.mist < .1)
  }
})

test('moonlit highlights follow only the shared bass pulse', () => {
  const { response, state, run } = fixture()
  for (const ridge of response.ridges) { ridge.target = .8; ridge.accent = 1 }
  run(30)
  assert.equal(state.silver, 0)
  response.pulse = .62
  run(1)
  assert.equal(state.silver, .62)
  response.pulse = 0
  run(1)
  assert.equal(state.silver, 0)
})

test('the halo follows held bass and low attacks only while the moon is exposed', () => {
  for (const hz of [30, 60, 120]) {
    const { response, state, run } = fixture(hz)
    response.pulse = .45
    assert.equal(run(hz).halo, 0)
    response.light.opening = 1
    run(hz)
    const held = state.halo
    assert.ok(Math.abs(held - .65 * .45) < .001)
    response.lowPulse = .8
    response.pulse = .65
    run(hz / 10)
    assert.ok(state.halo > held + .3 && state.halo < .7)
    response.fresh = false
    run(hz)
    assert.ok(state.halo < .001)
    response.fresh = true
    response.lowPulse = response.pulse = 0
    for (const ridge of response.ridges) ridge.target = ridge.accent = 1
    assert.ok(run(hz).halo < .001)
    response.light.opening = .01
    response.pulse = 1
    assert.equal(run(1).halo, 0)
  }
})

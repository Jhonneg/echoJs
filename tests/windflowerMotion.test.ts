import assert from 'node:assert/strict'
import test from 'node:test'
import { advanceWindflowerMotion, createWindflowerMotion } from '../src/scenes/lavender-peaks/windflowerMotion.ts'

function run(seconds: number, hz: number, mids = 0) {
  const motion = createWindflowerMotion()
  for (let i = 0; i < seconds * hz; i++)
    advanceWindflowerMotion(motion, 1 / hz, mids, false)
  return motion
}

test('the sky, mist, meadow and fireflies keep moving through eight seconds of silence', () => {
  const idle = run(8, 60)
  assert.ok(idle.clouds > 0 && idle.fog > 0 && idle.clouds !== idle.fog)
  assert.ok(idle.wind > 0 && idle.flies > 0 && idle.wind !== idle.flies)
  assert.ok(idle.curtain > 0 && idle.energy === 0)
  assert.ok(idle.driftX !== 0 && idle.driftY !== 0)
})

test('sustained mids change only the curtain motion, consistently across frame rates', () => {
  const idle = run(8, 60)
  const playing = run(8, 60, .75)
  assert.ok(playing.energy > .7 && playing.curtain > idle.curtain)
  assert.deepEqual({ ...idle, curtain: playing.curtain, energy: playing.energy }, playing)
  for (const hz of [30, 120]) {
    const other = run(8, hz, .75)
    for (const key of Object.keys(other) as (keyof typeof other)[])
      assert.ok(Math.abs(other[key] - playing[key]) < .002, key)
  }
})

test('reduced motion holds the current pose and long frames cannot skip a gust', () => {
  const pose = run(5, 60, 1)
  const held = { ...pose }
  advanceWindflowerMotion(pose, 3, 0, true)
  for (const dt of [0, -1, NaN, Infinity]) advanceWindflowerMotion(pose, dt, 0, false)
  assert.deepEqual(pose, held)
  advanceWindflowerMotion(pose, 8, 0, false)
  advanceWindflowerMotion(held, .1, 0, false)
  assert.deepEqual(pose, held)
})

test('drop speeds advance continuously and return to ambient rates without resetting phase', () => {
  const results = [30, 60, 120].map(hz => {
    const m = run(2, hz)
    const idle = run(3, hz)
    for (let i = 0; i < hz; i++) advanceWindflowerMotion(m, 1 / hz, 0, false, .7)
    const held = { ...m }
    advanceWindflowerMotion(m, 1 / hz, 0, true, 1)
    assert.deepEqual(m, held)
    advanceWindflowerMotion(m, 1 / hz, 0, false, 0)
    const next = { ...idle }
    advanceWindflowerMotion(next, 1 / hz, 0, false)
    for (const key of ['clouds', 'fog', 'wind', 'flies', 'curtain'] as const) {
      assert.ok(held[key] > idle[key], key)
      assert.ok(Math.abs((m[key] - held[key]) - (next[key] - idle[key])) < 1e-9, key)
    }
    return held
  })
  for (const key of Object.keys(results[0]) as (keyof typeof results[0])[])
    assert.ok(Math.abs(results[0][key] - results[2][key]) < 1e-9, key)
})

test('drift stays small through repeated wraps and all shader phases stay bounded', () => {
  const m = createWindflowerMotion()
  for (let i = 0; i < 12000; i++) {
    advanceWindflowerMotion(m, 1 / 30, .7, false, .8)
    assert.ok(Math.abs(m.driftX) <= .65 && Math.abs(m.driftY) <= .42)
    assert.ok(m.clouds >= 0 && m.clouds < 1 && m.fog >= 0 && m.fog < 1)
    for (const phase of [m.wind, m.flies, m.curtain])
      assert.ok(phase >= 0 && phase < 2 * Math.PI)
  }
})

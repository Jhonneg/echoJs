import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createSignal } from '../src/scenes/dead-air/signal.ts'
import { createRaveMotion, moveRave } from '../src/scenes/dead-air/raveMotion.ts'

test('No Sleep TV: one kick travels from the stage to the foreground once', () => {
  for (const fps of [30, 60, 120]) {
    const p = createRaveMotion(), s = createSignal()
    moveRave(p, s, 0)
    s.beats++
    s.kick = 1
    const height = [0, 0, 0], at = [0, 0, 0]
    for (let frame = 0; frame < fps; frame++) {
      moveRave(p, s, 1 / fps)
      p.rows.forEach((v, i) => {
        if (v > height[i]) { height[i] = v; at[i] = frame / fps }
      })
    }
    assert.ok(height.every(v => v > .94 && v <= 1))
    assert.ok(at[0] < at[1] && at[1] < at[2])
    assert.ok(Math.abs(at[2] - at[0] - .09) < .035)
    assert.ok(p.rows.every(v => v < .001))
    assert.equal(p.aim, 0)
    assert.deepEqual(p.lamps, [0, 0, 0, 0])
  }
})

test('No Sleep TV: mid hits alternate the fans, high hits chase in pairs, peaks fall independently', () => {
  const p = createRaveMotion(), s = createSignal()
  s.snare = s.hat = s.bands[3] = 1
  s.claps = 1
  moveRave(p, s, .1)
  assert.ok(p.aim > .8)
  assert.deepEqual(p.lamps, [1, 0, 0, 0])
  s.claps++
  s.ticks++
  s.bands[3] = 0
  moveRave(p, s, .1)
  assert.ok(p.aim < -.6)
  assert.ok(p.lamps[0] > 0 && p.lamps[0] < .6)
  assert.equal(p.lamps[1], 1)
  assert.deepEqual(p.peaks, [0, 0, 0, .935, 0, 0])
  assert.deepEqual(p.rows, [0, 0, 0])
})

test('No Sleep TV: freeze at zero delta and leave old crowd and lighting cues behind on return', () => {
  const p = createRaveMotion(), s = createSignal()
  s.drop = s.snare = s.hat = s.bands[1] = 1
  moveRave(p, s, .1)
  assert.ok(p.raise > .5)
  const frozen = structuredClone(p)
  s.beats = 8
  moveRave(p, s, 0)
  assert.deepEqual(p, frozen)
  s.changes++
  s.drop = s.snare = s.hat = s.bands[1] = 0
  s.kick = 1
  for (let i = 0; i < 12; i++) moveRave(p, s, 1 / 60)
  assert.deepEqual(p.rows, [0, 0, 0])
  assert.equal(p.raise, 0)
  assert.equal(p.aim, 0)
  assert.ok([...p.lamps, ...p.peaks].every(v => v === 0))
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { createDistrict, RAIL, updateDistrict } from '../src/scenes/nocturne/district.ts'
import { createSongShape } from '../src/scenes/nocturne/songShape.ts'
import { createRippleState, RIPPLE, updateRipples } from '../src/scenes/nocturne/ripples.ts'

test('N3: a cancelled build leaves the bridge clear, a drop crosses once at 30, 60 and 120 Hz', () => {
  for (const hz of [30, 60, 120]) {
    const d = createDistrict(),
      song = createSongShape()
    const step = () => updateDistrict(d, song, 1 / hz, 1, false, 0.4, 0)
    song.build = 0.86
    for (let i = 0; i < 8 * hz; i++) step()
    assert.equal(d.approach, song.build)
    assert.equal(d.crossing, false)
    song.build = 0
    step()
    assert.equal(d.approach, 0)
    assert.equal(d.passages, 0)
    song.structure.drops++
    for (let i = 0; i < RAIL.expressSeconds * hz; i++) {
      const before = d.x
      step()
      assert.ok(d.x > before && d.x <= RAIL.exit)
      if (i === hz) {
        assert.equal(d.express, true)
        song.structure.drops++
      }
    }
    step()
    assert.equal(d.crossing, false)
    song.structure.drops++
    step()
    assert.equal(d.passages, 1)
    for (let i = 0; i < hz * RAIL.recovery; i++) step()
    assert.equal(d.passages, 1, 'ignored drops never queue')
    song.structure.drops++
    step()
    assert.equal(d.passages, 2)
  }
})

test('N3: regular trains get faster and more frequent, with no overlap or dispatch into a build', () => {
  for (const [section, interval, duration] of [
    [0, 90, 16],
    [0.5, 55, 10],
    [1, 35, 6],
  ]) {
    const d = createDistrict(),
      song = createSongShape()
    song.structure.section = section
    song.build = 0.65
    const step = () => updateDistrict(d, song, 1 / 60, 1, false, 0, 0)
    for (let i = 0; i < 60 * interval; i++) step()
    assert.equal(d.passages, 0)
    song.build = 0
    step()
    assert.ok(d.crossing && !d.express && d.duration <= duration)
    song.structure.drops++
    step()
    assert.equal(d.passages, 1)
    assert.equal(d.express, false)
  }
})

test('N3: reduced motion, zero gain and session replacement cannot replay drops or splashes', () => {
  const d = createDistrict(),
    song = createSongShape()
  song.session = 1
  song.structure.drops++
  updateDistrict(d, song, 0.05, 1, true, 1, 0.42)
  assert.equal(d.angle, 0)
  assert.equal(d.clock, 0)
  song.structure.drops++
  updateDistrict(d, song, 0.05, 0, false, 1, 0.42)
  updateDistrict(d, song, 0.05, 1, false, 0, 0)
  assert.equal(d.passages, 0)
  assert.equal(d.impact, 0)
  song.structure.drops++
  updateDistrict(d, song, 0.05, 1, false, 1, 0.42)
  assert.ok(d.express && d.impact > 0)
  updateDistrict(d, createSongShape(), 0.05, 1, false, 0, 0)
  assert.ok(!d.crossing && d.impact === 0)
})

test('N3: every strong attack starts centrally even when the ripple pool wraps', () => {
  const r = createRippleState()
  for (let i = 1; i <= 12; i++) {
    const slot = r.slot * 4
    updateRipples(r, i, RIPPLE.maxPeak, 1, i, true)
    assert.deepEqual([...r.rings.slice(slot, slot + 2)], RIPPLE.spots[0])
    assert.ok(r.out[slot + 3] > 0)
  }
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { LANES, flightX, faultAge, signPower } from '../src/scenes/nocturne/cityMotion.ts'
import { createDistrict, updateDistrict } from '../src/scenes/nocturne/district.ts'
import { createSongShape } from '../src/scenes/nocturne/songShape.ts'

test('N3: air lanes cross in opposite directions with downtime before wrapping', () => {
  assert.equal(LANES[0].direction, -LANES[1].direction)
  for (const lane of LANES) {
    const start = lane.period - lane.offset
    const direction = lane.direction
    assert.equal(flightX(start - .1, lane), null)
    assert.ok(Math.abs(flightX(start + 6.5, lane)!) < 1e-8)
    assert.ok(flightX(start + 1, lane)! * direction < 0)
    assert.ok(flightX(start + 12, lane)! * direction > 0)
    assert.equal(flightX(start + 14, lane), null)
  }
})

test('N3: the blade has isolated dips and never flashes above normal', () => {
  let dips = 0
  let previous = 1
  for (let i = 0; i < 61 * 60; i++) {
    const time = i / 60
    const power = signPower(faultAge(time, false))
    assert.ok(power >= .3 && power <= 1)
    if (power < 1 && previous === 1) dips++
    previous = power
    assert.equal(faultAge(time, true), Infinity)
  }
  assert.equal(dips, 3)
  assert.equal(signPower(Infinity), 1)
})

test('N3: reduced motion freezes city time and suppresses an active fault', () => {
  const district = createDistrict(), song = createSongShape()
  district.clock = 9.2
  assert.ok(Number.isFinite(faultAge(district.clock, false)))
  updateDistrict(district, song, .1, 1, true, 1, 1)
  assert.equal(district.clock, 9.2)
  assert.equal(signPower(faultAge(district.clock, true)), 1)
})

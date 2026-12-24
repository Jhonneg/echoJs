import test from 'node:test'
import assert from 'node:assert/strict'
import { SIGNS, createSigns, signPulse, updateSigns } from '../src/scenes/nocturne/signs.ts'
import { createDistrict, updateDistrict } from '../src/scenes/nocturne/district.ts'
import { createSongShape } from '../src/scenes/nocturne/songShape.ts'

test('LAIN lights from top to bottom on a bass hit, then settles, at 30, 60 and 120 Hz', () => {
  for (const hz of [30, 60, 120]) {
    const s = createSigns(), first = [-1, -1, -1, -1], peak = [0, 0, 0, 0]
    for (let i = 0; i < 1.2 * hz; i++) {
      updateSigns(s, i === 0 ? .5 : 0, 0, 0, 1 / hz, 1, false)
      s.letters.forEach((level, k) => {
        if (level > .2 && first[k] < 0) first[k] = i / hz
        peak[k] = Math.max(peak[k], level)
      })
    }
    assert.ok(first[0] <= 1.01 / hz, `the top letter answers at once (${first})`)
    for (let k = 1; k < 4; k++) assert.ok(first[k] > first[k - 1], `${hz} Hz ${first}`)
    assert.ok(first[3] < SIGNS.gap, `${first}`)
    assert.ok(peak.every(p => p > .5 && p <= .86), `${hz} Hz ${peak}`)
    assert.ok(s.letters.every(level => level < .02))
    assert.ok(s.focus > .5)
    for (let i = 0; i < 6 * hz; i++) updateSigns(s, 0, 0, 0, 1 / hz, 1, false)
    assert.ok(s.focus < .01, 'the steady glow returns')
  }
})

test('LAIN: crowded hits never cut a sweep short, and a stronger hit lights it more', () => {
  const s = createSigns(), peak = [0, 0, 0, 0]
  for (let i = 0; i < 120; i++) {
    updateSigns(s, .5, 0, 0, 1 / 60, 1, false)
    s.letters.forEach((level, k) => { peak[k] = Math.max(peak[k], level) })
  }
  assert.ok(peak.every(p => p > .5 && p <= 1), `${peak}`)
  const soft = createSigns(), hard = createSigns()
  updateSigns(soft, .2, 0, 0, 1 / 60, 1, false)
  updateSigns(hard, .6, 0, 0, 1 / 60, 1, false)
  assert.ok(hard.letters[0] > 2 * soft.letters[0])
})

test('BIDU speeds up through a build and sends one pulse per drop', () => {
  const s = createSigns()
  const step = (build: number, drops: number, seconds: number) => {
    let starts = 0, from = s.lead, turned = 0
    for (let i = 0; i < seconds * 60; i++) {
      const before = s.pulseAge
      updateSigns(s, 0, build, drops, 1 / 60, 1, false)
      if (s.pulseAge < before && s.pulseAge === 0) starts++
      turned += (s.lead - from + 2 * Math.PI) % (2 * Math.PI)
      from = s.lead
    }
    return { starts, turned }
  }
  assert.deepEqual(step(0, 0, 2), { starts: 0, turned: 0 })
  const slow = step(.4, 0, 2).turned, fast = step(1, 0, 2).turned
  assert.ok(slow > 0 && fast > 2 * slow, `${slow} ${fast}`)
  assert.ok(s.charge > .95)
  assert.equal(step(0, 1, 3).starts, 1)
  assert.ok(s.charge < .05)
  assert.equal(signPulse(s).level, 0)
  updateSigns(s, 0, 0, 2, 1 / 60, 1, false)
  const early = signPulse(s)
  step(0, 2, .5)
  const late = signPulse(s)
  assert.ok(early.level === 1 && late.level > 0 && late.level < early.level && late.spread > early.spread)
})

test('Signs: reduced motion and zero Reactivity stay at rest and never replay a drop', () => {
  for (const [gain, reduced] of [[1, true], [0, false]] as const) {
    const s = createSigns()
    for (let i = 0; i < 60; i++) updateSigns(s, .6, 1, 1, 1 / 60, gain, reduced)
    assert.ok(s.letters.every(level => level === 0))
    assert.equal(s.charge, 0)
    assert.equal(s.focus, 0)
    assert.equal(s.lead, 0)
    updateSigns(s, 0, 0, 1, 1 / 60, 1, false)
    assert.equal(signPulse(s).level, 0)
  }
})

test('Signs: a new song clears the lights but the satellite keeps its place', () => {
  const d = createDistrict(), song = createSongShape()
  Object.assign(d.signs, { lead: 2, charge: 1, pulseAge: .1 })
  song.session = 5
  updateDistrict(d, song, 1 / 60, 1, false, 0, 0)
  assert.deepEqual(d.signs, { ...createSigns(), lead: 2 })
})

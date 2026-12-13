import test from 'node:test'
import assert from 'node:assert/strict'
import { createDistrict, RAIL, signalLevel, updateDistrict } from '../src/scenes/nocturne/district.ts'
import { createGrid, FLOORS, updateGrid } from '../src/scenes/nocturne/grid.ts'
import { createNocturneVisualState } from '../src/scenes/nocturne/visualState.ts'
import { createSongShape } from '../src/scenes/nocturne/songShape.ts'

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

test('N3: reduced motion, zero gain and session replacement cannot replay drops or railway signals', () => {
  const d = createDistrict(),
    song = createSongShape()
  song.session = 1
  song.structure.drops++
  updateDistrict(d, song, 0.05, 1, true, 1, 0.42)
  assert.equal(d.clock, 0)
  song.structure.drops++
  updateDistrict(d, song, 0.05, 0, false, 1, 0.42)
  updateDistrict(d, song, 0.05, 1, false, 0, 0)
  assert.equal(d.passages, 0)
  assert.equal(d.impact, 0)
  song.structure.drops++
  updateDistrict(d, song, 0.05, 1, false, 1, 0.42)
  assert.ok(d.express && d.impact > 0)
  d.grid.dropAge = 0.1
  d.grid.pulses[0].age = 0.2
  updateDistrict(d, createSongShape(), 0.05, 1, false, 0, 0)
  assert.ok(!d.crossing && d.impact === 0)
  assert.deepEqual(d.grid, createGrid())
})

function skyline(hz = 60) {
  const state = createNocturneVisualState()
  const grid = createGrid()
  Object.assign(state.song.structure, { since: 12, section: .4, sectionAvg: .18 })
  function advance(seconds: number, gain = 1, reduced = false) {
    for (let i = 0; i < Math.round(seconds * hz); i++) updateGrid(grid, state, 1 / hz, gain, reduced)
  }
  return { grid, state, song: state.song, advance }
}

test('Sleeping Giants: quiet intros stay dormant, then sections occupy different groups of windows', () => {
  const { grid, song, advance } = skyline()
  song.structure.since = 1
  advance(1)
  assert.ok(grid.floors.every(x => x === 0))
  song.structure.since = 12
  advance(4)
  assert.ok(grid.floors.some(x => x > .3) && grid.floors.some(x => x === 0))
  assert.notDeepEqual(grid.floors.slice(0, FLOORS), grid.floors.slice(FLOORS, FLOORS * 2))
  assert.ok(grid.contours.every(x => x === 0))
  assert.ok(grid.shafts.every(x => x === 0))
})

test('Sleeping Giants: individual bands and repeated kicks change the street but never the skyline', () => {
  const a = skyline(), b = skyline()
  a.song.groove = b.song.groove = .9
  let peak = 0
  for (let i = 0; i < 600; i++) {
    a.state.bassHit = i % 20 === 0 ? 1 : 0
    a.state.channels.magentaMain.level = i % 2
    a.state.channels.cyanWindows.level = i % 3 / 2
    a.state.channels.violet.level = i % 5 / 4
    a.advance(1 / 60)
    b.advance(1 / 60)
    peak = Math.max(peak, a.grid.curb[0] - b.grid.curb[0])
    for (const key of ['floors', 'contours', 'shafts', 'conduit', 'deck'] as const) {
      assert.deepEqual(a.grid[key], b.grid[key])
    }
  }
  assert.ok(peak > .7)
})

test('Sleeping Giants: a cancelled build lights the lower shafts first and never fires the frame', () => {
  const { grid, song, advance } = skyline()
  song.build = 1
  advance(2)
  for (let i = 0; i < 3; i++) {
    assert.ok(grid.shafts[i * FLOORS] > .9)
    assert.equal(grid.shafts[(i + 1) * FLOORS - 1], 0)
  }
  song.build = 0
  advance(4)
  assert.ok(grid.shafts.every(x => x === 0) && grid.contours.every(x => x === 0))
})

test('Sleeping Giants: all three wake together, hold through kicks and retreat from the roof down', () => {
  for (const hz of [30, 60, 120]) {
    const { grid, song, advance } = skyline(hz)
    song.structure.drops++
    advance(1.2)
    assert.ok(grid.contours[0] > .8 && grid.contours[FLOORS - 1] < .1)
    for (const i of [1, 2]) assert.deepEqual(grid.contours.slice(0, FLOORS), grid.contours.slice(i * FLOORS, (i + 1) * FLOORS))
    advance(1.3)
    assert.ok(grid.contours.every(x => x > .85))
    song.groove = .8
    const lit = grid.contours.slice(), cables = grid.conduit.slice()
    advance(7)
    assert.deepEqual(grid.contours, lit)
    assert.notDeepEqual(grid.conduit, cables)
    song.groove = 0
    song.breakdown = 1
    advance(2.8)
    assert.ok(grid.contours[0] > .8 && grid.contours[FLOORS - 1] < .1)
    assert.ok(grid.shafts[0] > .8 && grid.shafts[FLOORS - 1] < .03)
    song.structure.since = 0
    advance(8)
    assert.ok(grid.contours.every(x => x === 0) && grid.shafts.every(x => x === 0))
    assert.ok(grid.floors.every(x => x < .01))
  }
})

test('Sleeping Giants: a sustained groove can wake the towers without a drop and holds through short rests', () => {
  const { grid, song, advance } = skyline()
  song.groove = 1
  advance(1)
  assert.equal(grid.power, 0)
  advance(4)
  assert.equal(grid.power, 1)
  song.groove = 0
  advance(1)
  assert.equal(grid.power, 1)
  advance(9)
  assert.equal(grid.power, 0)
})

test('Sleeping Giants: suppressed drops never replay and reduced motion stops all travelling waves', () => {
  for (const reduced of [true, false]) {
    const { grid, song, state, advance } = skyline()
    song.structure.drops++
    advance(3)
    state.bassHit = 1
    advance(.1)
    song.structure.drops++
    advance(.1, reduced ? 1 : 0, reduced)
    state.bassHit = 0
    advance(.5)
    assert.equal(grid.dropAge, Infinity)
    assert.equal(grid.power, 0)
    assert.equal(grid.phase, 0)
    assert.ok(grid.pulses.every(p => p.age === Infinity))
    assert.ok(grid.contours.every(x => x === 0))
  }
})

test('Sleeping Giants: reactivity scales light levels without changing the shape of a build', () => {
  const full = skyline(), half = skyline()
  full.song.build = .64
  half.song.build = .32
  full.advance(6)
  half.advance(6, .5)
  for (const key of ['floors', 'shafts', 'deck'] as const) {
    assert.ok(full.grid[key].some(x => x > 0))
    full.grid[key].forEach((level, i) => assert.equal(half.grid[key][i], level * .5))
  }
  half.advance(.1, 0)
  for (const key of ['floors', 'shafts', 'contours', 'deck', 'conduit'] as const) {
    assert.ok(half.grid[key].every(x => x === 0))
  }
})

test('N3: curb lights charge toward the listener, then send one amber wave back', () => {
  const state = createNocturneVisualState()
  const grid = createGrid()
  state.song.build = 0.5
  updateGrid(grid, state, 0, 1, false)
  assert.equal(grid.curb[0], 0)
  assert.ok(grid.curb.at(-1)! > 0.7)
  state.song.build = 0
  state.song.structure.drops++
  updateGrid(grid, state, 0, 1, false)
  const step = (n: number) => {
    for (let i = 0; i < n; i++) updateGrid(grid, state, 1/60, 1, false)
  }
  step(8)
  assert.ok(grid.gold[0] > 0.95 && grid.gold.at(-1) === 0)
  step(37)
  assert.ok(grid.gold[0] === 0 && grid.gold.at(-1)! > 0.95)
  step(48)
  assert.ok(grid.gold.every(level => level === 0))
})

test('Railway signals start at the centre, reach both ends and fade', () => {
  for (const hz of [30, 60, 120]) {
    const d = createDistrict(), song = createSongShape()
    const step = (hit = 0) => updateDistrict(d, song, 1 / hz, 1, false, 1, hit)
    step(1)
    assert.equal(signalLevel(d, 0), 1)
    assert.equal(signalLevel(d, 1), 0)
    for (let i = 0; i < Math.ceil(.24 * hz); i++) step()
    assert.equal(signalLevel(d, 0), 0)
    assert.ok(signalLevel(d, 1) > .7)
    for (let i = 0; i < hz; i++) step()
    assert.equal(signalLevel(d, 1), 0)
  }
})

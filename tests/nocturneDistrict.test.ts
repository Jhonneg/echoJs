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
  d.grid.outage = 0.1
  d.grid.pulses[0].age = 0.2
  updateDistrict(d, createSongShape(), 0.05, 1, false, 0, 0)
  assert.ok(!d.crossing && d.impact === 0)
  assert.deepEqual(d.grid, createGrid())
})

test('N3: each tower follows its own band and builds fill the lower floors first', () => {
  const state = createNocturneVisualState()
  const grid = createGrid()
  const bands = [state.channels.magentaMain, state.channels.cyanWindows, state.channels.violet]
  bands.forEach((band, index) => {
    band.level = 1
    updateGrid(grid, state, 0, 1, false)
    grid.floors.forEach((level, row) => {
      assert.equal(level === 1, Math.floor(row / FLOORS) === index)
    })
    band.level = 0
  })
  state.song.build = 0.5
  updateGrid(grid, state, 0, 1, false)
  for (let tower = 0; tower < 3; tower++) {
    const bottom = tower * FLOORS
    assert.ok(grid.floors[bottom] > 0.6 && grid.floors[bottom + FLOORS - 1] < 0.2)
  }
})

test('N3: a second kick leaves the first wave free to complete both spans', () => {
  for (const hz of [30, 60, 120]) {
    const state = createNocturneVisualState()
    const grid = createGrid()
    for (let i = 0; i <= 1.5 * hz; i++) {
      state.bassHit = i === 0 || i === hz / 2 ? 1 : 0
      updateGrid(grid, state, 1 / hz, 1, false)
      if (i === Math.round(0.08 * hz)) {
        assert.ok(grid.conduit[0] > 0.9 && grid.conduit.at(-1)! < 0.2)
      }
      if (i === Math.round(0.64 * hz)) {
        assert.ok(grid.conduit[0] > 0.4 && grid.conduit.at(-1)! > 0.9)
      }
    }
    assert.ok(grid.conduit.every(level => level < 0.2))
  }
})

test('N3: drops cut power left to right, restore it upwards and settle back to idle', () => {
  const state = createNocturneVisualState()
  const grid = createGrid()
  const advance = (frames: number) => {
    for (let i = 0; i < frames; i++) updateGrid(grid, state, 1 / 60, 1, false)
  }
  advance(1)
  const baseline = grid.floors.slice()
  state.song.structure.drops++
  advance(13)
  assert.equal(grid.floors[0], 0)
  assert.ok(grid.floors[FLOORS] > 0)
  advance(15)
  assert.equal(grid.floors[FLOORS], 0)
  assert.ok(grid.floors[2 * FLOORS] > 0)
  advance(15)
  assert.equal(grid.floors[2 * FLOORS], 0)
  assert.ok(grid.floors[0] > 0.8 && grid.floors[FLOORS - 1] === 0)
  advance(100)
  assert.deepEqual(grid.floors, baseline)
})

test('N3: reduced motion and zero gain clear bridge waves and consume drops without replay', () => {
  const state = createNocturneVisualState()
  const grid = createGrid()
  for (const reduced of [true, false]) {
    state.bassHit = 1
    updateGrid(grid, state, 0, 1, false)
    state.song.structure.drops++
    updateGrid(grid, state, 0.05, reduced ? 1 : 0, reduced)
    state.bassHit = 0
    updateGrid(grid, state, 0.05, 1, false)
    assert.equal(grid.outage, Infinity)
    assert.ok(grid.conduit.every(level => level < 0.2))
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

test('N3: groove chases follow actual bass impacts across the curb and up the towers', () => {
  const state = createNocturneVisualState()
  const grid = createGrid()
  state.song.groove = 1
  updateGrid(grid, state, 0, 1, false)
  assert.ok(grid.floors.every(x => x < .2))
  state.bassHit = 1
  updateGrid(grid, state, 0, 1, false)
  state.bassHit = 0
  updateGrid(grid, state, .06, 1, false)
  assert.ok(grid.curb[0] > .9 && grid.floors[0] > .8)
  assert.ok(grid.floors[FLOORS - 1] < .2)
  for (let i = 0; i < 5; i++) updateGrid(grid, state, .09, 1, false)
  assert.ok(grid.floors[FLOORS - 1] > .8 && grid.floors[0] < .2)
  updateGrid(grid, state, .01, 1, true)
  assert.ok(grid.curb.every(x => x === 0))
  assert.ok(grid.floors.every(x => x < .2))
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

import assert from 'node:assert/strict'
import test from 'node:test'
import { createStructure, type Structure } from '../src/audio/music/structure.ts'
import { createBayStory, resetBayStory, STORY, updateBayStory, type BayStory } from '../src/scenes/delirium/planet.ts'

type Moment = Partial<Structure> & { live?: boolean, gain?: number }
// Bass is present unless a moment says otherwise.
const song = (m: Moment): Structure => ({ ...createStructure(), since: 60, energy: .4, bassFast: .5, bassPeak: .5, section: .4, ...m })
const values = (s: BayStory) => [...s.bay, ...s.wave]
const still = [0, 0, 0, STORY.waveFrom, 0]

/** Plays `at(t)` and returns one row a frame. Every frame must stay bounded and move smoothly. */
function play(story: BayStory, seconds: number, at: (t: number) => Moment, fps = 60) {
  const rows: number[][] = []
  let before = values(story)
  for (let i = 0; i < seconds * fps; i++) {
    const m = at(i / fps)
    updateBayStory(story, song(m), m.live ?? true, i / fps, 1 / fps, m.gain ?? 1)
    const row = values(story)
    assert.ok([0, 1, 2, 4].every(k => row[k] >= 0 && row[k] <= 1 && Math.abs(row[k] - before[k]) < 3 / fps), `${i / fps}: ${before} to ${row}`)
    rows.push(before = row)
  }
  return rows
}
const waves = (rows: number[][]) => rows.filter((r, i) => r[4] > 0 && !(rows[i - 1]?.[4] > 0)).length
const dropAt = (when: number, m: Moment = {}) => (t: number): Moment => ({ drops: t >= when ? 1 : 0, section: t >= when ? 1 : .4, ...m })

test('at rest, and with reduced motion, nothing ever moves', () => {
  const story = createBayStory()
  assert.deepEqual(values(story), still)
  for (const row of play(story, 40, t => ({ ...dropAt(5)(t), build: t < 5 ? 1 : 0, gain: 0 }))) assert.deepEqual(row, still)
})

test('even a weak build draws the tide out and sharpens the water, and it eases back if the build fades', () => {
  const peaks = [.15, .29, .5].map(build => {
    const story = createBayStory(), rows = play(story, 4, () => ({ build }))
    assert.equal(story.bay[0], 0)
    assert.equal(waves(rows), 0)
    const [, water, tide] = play(story, 6, () => ({ build: 0 })).at(-1)!
    assert.ok(tide < .01 && Math.abs(water - STORY.hint) < .06)
    return rows.at(-1)!
  })
  assert.ok(peaks[0][2] > .1 && peaks[1][2] > .6 && peaks[2][2] > .95 && peaks[2][1] > .95)
})

test('losing the bass for a while draws the tide out, but a short gap or a song without bass does not', () => {
  const run = (from: number, to: number, before = .5) => play(createBayStory(), 16, t => ({ bassFast: t < from ? before : t < to ? .02 : before }))
  assert.ok(run(4, 12)[11.9 * 60][2] > .95)
  assert.ok(run(4, 6).every(r => r[2] === 0))
  assert.ok(run(4, 12, .1).every(r => r[2] === 0))
})

test('a drop sends one wave in and lifts the planet once, from the frame it lands', () => {
  const at = 6 * 60, rows = play(createBayStory(), 14, t => ({ ...dropAt(6)(t), build: .5 * Math.exp(-Math.max(0, t - 6)) }))
  assert.equal(rows[at - 1][0], 0)
  assert.ok(rows[at][0] > 0)
  for (let i = at + 1; i < rows.length; i++) assert.ok(rows[i][0] >= rows[i - 1][0], 'one single brightening')
  const risen = rows.findIndex(r => r[0] > .95) / 60 - 6, ashore = rows.findIndex(r => r[3] >= 0) / 60 - 6
  assert.ok(risen > 1 && risen < 1.5, `${risen}`)
  assert.ok(ashore > 2 && ashore < 2.6, `${ashore}`)
  const wave = rows.slice(at, at + STORY.waveTime * 60)
  assert.ok(wave.every((r, i) => !i || r[3] > wave[i - 1][3]))
  assert.ok(wave[30][3] - wave[29][3] > 2 * (wave[120][3] - wave[119][3]), 'it slows toward the beach')
  assert.equal(Math.max(...wave.map(r => r[4])), 1)
  assert.equal(waves(rows), 1)
  assert.equal(rows.at(-1)![4], 0)
  assert.ok(Math.abs(rows.at(-1)![2] - STORY.ebb) < .01)
})

test('the planet holds at least 8 s, stays while the song is loud, and outlasts the sky in the water', () => {
  const short = play(createBayStory(), 20, t => ({ ...dropAt(2)(t), section: .1 }))
  assert.ok(short[9.9 * 60][0] > .99 && short[15.5 * 60][0] < .06)
  const rows = play(createBayStory(), 60, t => ({ ...dropAt(2)(t), section: t < 40 ? .7 : .2 }))
  assert.ok(rows[40 * 60][0] > .99)
  const fading = rows[44 * 60]
  assert.ok(fading[0] > .1 && fading[0] < .5)
  const share = (fading[1] - STORY.hint) / (STORY.held - STORY.hint)
  assert.ok(share > fading[0])
  assert.equal(rows.at(-1)![0], 0)
})

test('returning bass does not repeat the wave, and a drop after a rest does', () => {
  const every8 = play(createBayStory(), 60, t => ({ drops: Math.floor(t / 8), section: .9 }))
  assert.equal(waves(every8), 1)
  assert.ok(every8.slice(12 * 60).every(r => r[0] > .99))
  const choruses = (gap: number) => play(createBayStory(), gap + 20, t => ({ drops: t < 2 ? 0 : t < 2 + gap ? 1 : 2, section: .1 }))
  assert.equal(waves(choruses(20)), 1)
  assert.equal(waves(choruses(35)), 2)
})

test('a count that restarts, or a song joined half way, is not a drop', () => {
  const rows = play(createBayStory(), 30, t => ({ drops: t < 10 ? 4 : t < 20 ? 0 : 0, section: .4 }))
  assert.equal(waves(rows), 0)
  assert.ok(rows.every(r => r[0] === 0))
  assert.equal(waves(play(createBayStory(), 30, t => ({ drops: t < 10 ? 4 : t < 20 ? 0 : 1 }))), 1)
})

test('a long loud song without drops gets a slow visit with no wave', () => {
  const rows = play(createBayStory(), 110, () => ({ section: 1 })), from = rows.findIndex(r => r[0] > 0) / 60
  assert.ok(from > 44 && from < 46)
  assert.equal(waves(rows), 0)
  assert.ok(rows[Math.round((from + 2) * 60)][0] < .6 && rows[Math.round((from + 8) * 60)][0] > .98)
  assert.equal(rows.at(-1)![0], 0)
  assert.ok(play(createBayStory(), 110, t => ({ section: t % 15 < 12 ? 1 : .5 })).every(r => r[0] === 0))
})

test('pause, silence and Reactivity 0 ease back to exact rest, and one late frame does nothing', () => {
  for (const stop of [{ live: false }, { since: 0, section: 1 }, { gain: 0 }] as Moment[]) for (const after of [1, 6]) {
    const rows = play(createBayStory(), 26, t => ({ ...dropAt(4)(t), build: t < 4 ? .5 : 0, ...(t >= 4 + after ? stop : {}) }))
    assert.ok(rows[(4 + after) * 60][0] > .5)
    assert.ok(rows[(4 + after + 7) * 60][0] < .03)
    assert.deepEqual(rows.at(-1), still)
  }
  const hiccup = play(createBayStory(), 12, t => ({ ...dropAt(2)(t), live: !(t > 6 && t < 6.3) }))
  assert.ok(hiccup.slice(5 * 60).every(r => r[0] > .99))
})

test('Reactivity scales every part, and changing it mid-wave does not cut the wave off', () => {
  const full = play(createBayStory(), 8, dropAt(4)), half = play(createBayStory(), 8, dropAt(4, { gain: .5 }))
  for (const k of [0, 1, 4]) assert.ok(Math.abs(half[5.2 * 60][k] - full[5.2 * 60][k] / 2) < 1e-6)
  play(createBayStory(), 8, t => ({ ...dropAt(4)(t), gain: t < 5.2 ? 1 : .2 }))
})

test('timing is the same at 30, 60 and 120 frames a second', () => {
  const run = (fps: number) => play(createBayStory(), 16, t => ({ ...dropAt(6)(t), build: t < 6 ? .4 : 0 }), fps)
  const slow = run(30), mid = run(60), fast = run(120)
  for (const t of [4, 6.5, 7, 8, 9, 14]) for (const k of [0, 1, 2, 4]) {
    assert.ok(Math.abs(slow[t * 30 - 1][k] - fast[t * 120 - 1][k]) < .06, `${t} ${k}`)
    assert.ok(Math.abs(mid[t * 60 - 1][k] - fast[t * 120 - 1][k]) < .03)
  }
})

test('bad numbers and long frames stay bounded, and the uniform arrays are never replaced', () => {
  const story = createBayStory(), { bay, wave } = story
  for (const [dt, gain] of [[NaN, 1], [90, 1], [-1, 1], [.016, NaN], [.016, 7]]) {
    updateBayStory(story, song({ build: NaN, section: NaN, drops: 3 }), true, NaN, dt, gain)
    assert.ok(values(story).every(Number.isFinite) && [...bay, wave[1]].every(v => v >= 0 && v <= 1))
  }
  play(story, 6, dropAt(1))
  assert.ok(bay[0] > 0)
  resetBayStory(story)
  assert.deepEqual(values(story), still)
  assert.ok(story.bay === bay && story.wave === wave)
  assert.deepEqual(story, createBayStory())
})

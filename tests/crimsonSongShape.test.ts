import test from 'node:test'
import assert from 'node:assert/strict'
import { createMusicFeatureStore } from '../src/audio/musicFeatures.ts'
import { emptySixBands } from '../src/audio/signal.ts'
import { SONG_SHAPE, createSongShape, updateSongShape } from '../src/scenes/crimson-horizon/songShape.ts'
import { createValley, launchValleyWave, writeValleyUniforms, VALLEY_LIFETIME } from '../src/scenes/crimson-horizon/valley.ts'
import { terrainFragment } from '../src/scenes/crimson-horizon/material.ts'

// Bloom's calibrated BR9 song as kneed levels, converted back to the raw six-band energies the
// shared analysis publishes: intro 0–14 s, build 14–30 s, drop at 30 s, breakdown from 46 s.
type Levels = { bass: number; mids: number; highs: number }
const pulse = (t: number, level: number) => level * (0.91 + 0.09 * Math.cos(2 * Math.PI * 2 * t))
const song = (t: number): Levels => t < 14 ? { bass: 0.23, mids: 0.12, highs: 0 }
  : t < 30 ? { bass: 0.24, mids: 0.12 + (0.05 * (t - 14)) / 16, highs: (0.25 * (t - 14)) / 16 }
  : t < 46 ? { bass: pulse(t, 0.41), mids: 0.15, highs: 0.08 }
  : { bass: 0.12, mids: 0.1, highs: 0 }
const raw = (k: number) => (0.18 * k) / (1 - k)
type Row = { t: number; front: number; afterglow: number; ignition: number; light: number; heldLight: number; phase: number; build: number; surge: number; rim: number; haze: number; warmth: number; glow: number; corona: number; wave: number }

function run(seconds: number, levels: (t: number) => Levels, options: { reactivity?: number; reduced?: boolean; enabled?: boolean } = {}) {
  const store = createMusicFeatureStore(), state = createSongShape(), reader = store.reader
  const input: any = { session: 1, status: 'active', sampleRate: 48000, fftSize: 2048, events: [], sequence: 0, updatedAtSeconds: 0,
    energy: { low: 0, mid: 0, high: 0, overall: 0.3, six: emptySixBands() },
    context: { intensity: 0.3, brightness: 0, brightnessValid: false, activity: 0 } }
  const rows: Row[] = []
  for (let frame = 1; frame <= seconds * 60; frame++) {
    const t = frame / 60, x = levels(t)
    Object.assign(input.energy.six, { bass: raw(x.bass), lowMids: raw(x.mids), highMids: raw(x.mids), presence: raw(x.highs), air: raw(x.highs) })
    input.updatedAtSeconds = t
    store.publish(input)
    updateSongShape(state, reader.read(), 1 / 60, t, options.reactivity ?? 1, options.reduced ?? false, options.enabled ?? true)
    const { build, surge, rim, haze, warmth, glow, corona, wave } = state
    rows.push({ t, front: state.front, afterglow: state.afterglow, ignition: state.ignition, light: state.light, heldLight: state.heldLight, phase: state.phase, build, surge, rim, haze, warmth, glow, corona, wave })
  }
  return rows
}
const at = (rows: Row[], t: number) => rows[Math.round(t * 60) - 1]

test('a build strengthens the rims, thickens and warms the haze and widens the halo', () => {
  const rows = run(30, song)
  const intro = at(rows, 12), late = at(rows, 29.5)
  assert.ok(intro.build < 0.1 && intro.rim < 0.1, `quiet in the intro (${intro.build})`)
  assert.ok(late.build > 0.5, `building late in the build (${late.build})`)
  assert.ok(late.rim > 0.5, `the rims brighten (${late.rim})`)
  assert.ok(late.haze > 0.5 * SONG_SHAPE.hazeLift && late.warmth > 0.5 * SONG_SHAPE.warmthLift, 'the haze thickens and warms')
  assert.ok(late.glow > 0.5 * SONG_SHAPE.haloLift, 'the halo widens')
  assert.ok(rows.every(r => r.surge === 0 && r.corona === 0 && r.wave === 0), 'no flare or wave without a drop')
})

test('a drop launches one large wave and one soft sun flare that fades', () => {
  const rows = run(46, song)
  const waves = rows.filter(r => r.wave > 0)
  assert.equal(waves.length, 1, 'exactly one drop wave')
  assert.ok(waves[0].t >= 30 && waves[0].t < 31.5, `the wave launches at the drop (${waves[0].t})`)
  assert.ok(waves[0].wave > 1 && waves[0].wave <= SONG_SHAPE.dropWave, `larger than a bass wave (${waves[0].wave})`)
  const start = rows.findIndex(r => r.surge > 0), peak = rows.slice(start, start + 30).reduce((a, b) => (b.surge > a.surge ? b : a))
  assert.ok(rows[start].t >= 30 && rows[start].t < 31.5, `the flare starts at the drop (${rows[start].t})`)
  assert.ok(peak.surge > 0.6 && peak.corona > 0.6 && peak.glow > 0.4, `a strong flare (${peak.surge})`)
  assert.ok(rows[start].surge < peak.surge * 0.5, 'with a soft attack, not a one-frame flash')
  const after = rows.slice(rows.indexOf(peak))
  assert.ok(after.slice(1).every((r, i) => r.surge <= after[i].surge + 1e-9), 'a single fall, no second flash')
  assert.ok(at(rows, 39).surge < 0.05, 'faded within ~9 s')
  assert.ok(rows.every(r => r.rim <= 1 && r.glow <= SONG_SHAPE.haloLift + SONG_SHAPE.surgeGlow + 1e-9), 'bounded')
})

test('Reactivity 0, Legacy and steady music never react; reduced motion keeps the build only', () => {
  const zero = (r: Row) => r.afterglow === 0 && r.build === 0 && r.surge === 0 && r.rim === 0 && r.haze === 0 && r.glow === 0 && r.wave === 0
  assert.ok(run(40, song, { reactivity: 0 }).every(zero), 'Reactivity 0 is unchanged')
  assert.ok(run(40, song, { enabled: false }).every(zero), 'the Legacy profile is unchanged')
  const steady = run(60, t => ({ bass: pulse(t, 0.4), mids: 0.16, highs: 0.12 }))
  assert.ok(steady.every(r => r.surge === 0 && r.wave === 0) && Math.max(...steady.filter(r => r.t > 20).map(r => r.build)) < 0.2, 'steady music never builds or drops')
  const reduced = run(40, song, { reduced: true })
  assert.ok(reduced.every(r => r.surge === 0 && r.wave === 0 && r.afterglow === 0 && r.corona === 0), 'no wave or flare in reduced motion')
  assert.ok(at(reduced, 29.5).build > 0.5 && at(reduced, 29.5).rim > 0.5, 'the slow build response remains')
})

test('the drop wave is wider and longer than a full bass wave, and swells the sun base no more', () => {
  const valley = createValley(), hit = new Float32Array(16), drop = new Float32Array(16)
  launchValleyWave(valley, 0, 10, 1)
  writeValleyUniforms(valley, 0, 10.5, 1, hit)
  launchValleyWave(valley, 0, 10, SONG_SHAPE.dropWave)
  writeValleyUniforms(valley, 0, 10.5, 1, drop)
  const slot = 4 // the second launch took the next free slot
  assert.ok(drop[slot + 1] > hit[1] && drop[slot + 2] > hit[2] && drop[slot + 3] > hit[3], 'brighter, wider, longer trail')
  assert.equal(valley.swell, 1)
  const end = new Float32Array(16); writeValleyUniforms(valley, 0, 10 + VALLEY_LIFETIME + .01, 1, end)
  assert.ok(end[1] === 0 && end[5] === 0, 'both end on the usual lifetime')
  assert.match(terrainFragment, /songRim \* RIM_BUILD/)
  assert.match(terrainFragment, /songRim \* FLOOR_RIM_BUILD/)
})

test('the eclipse opens from the rim during builds, ignites on a drop and cools back down', () => {
  const rows = run(56, song)
  assert.equal(at(rows, 8).ignition, 0)
  const build = at(rows, 29.5).ignition
  assert.ok(build > .25 && build < .66)
  const launch = rows.findIndex(r => r.wave > 0)
  assert.ok(launch > 0)
  assert.equal(rows[launch - 1].front, 1)
  assert.equal(rows[launch].front, 0)
  assert.ok(Math.abs(rows[launch + 54].front - .5) < .001)
  assert.equal(rows[launch + 109].front, 1)
  assert.ok(at(rows, 32).ignition > .95)
  assert.ok(at(rows, 54).ignition < .01)
  for (let i = 1; i < rows.length; i++) {
    const frame = rows[i]
    assert.ok(Math.abs(frame.ignition - rows[i-1].ignition) < .1)
    assert.ok(frame.phase >= 0 && frame.phase < 2*Math.PI)
  }
  assert.ok(run(40, song, { reduced: true }).every(r => r.front === 1 && r.phase === 0 && r.ignition <= .65))
  assert.ok(run(40, song, { reactivity: 0 }).every(r => r.front === 1 && r.ignition === 0))
})

test('only a drop heats the terrain and the ridges cool more slowly than the disc', () => {
  const rows = run(56, song)
  assert.ok(rows.slice(0, 29 * 60).every(r => r.afterglow === 0))
  assert.ok(at(rows, 32).afterglow > .7)
  const late = at(rows, 39)
  assert.ok(late.afterglow > .15)
  // Without the loud section's hold, the disc would have closed further than the ridges have cooled.
  assert.ok(late.afterglow > 3.4 * late.surge)
  assert.ok(at(rows, 55).afterglow < .01)
  const half = run(40, song, { reactivity: .5 })
  assert.ok(half.every((r, i) => Math.abs(r.afterglow - .5 * rows[i].afterglow) < 1e-6))
})

test('pause fades the star while a new live session clears the previous ignition', () => {
  const state = createSongShape(), view = createMusicFeatureStore().reader.read()
  state.afterglow = state.ignition = 1
  updateSongShape(state, view, .03, 0, 1, false, true)
  assert.ok(state.afterglow > .95 && state.afterglow < 1)
  assert.ok(state.ignition > .95 && state.ignition < 1)
  updateSongShape(state, { ...view, status: 'active', session: 2 }, .03, .03, 1, false, true)
  assert.equal(state.afterglow, 0)
  assert.equal(state.ignition, 0)
})

test('a loud section holds the sun partly open after its drop and in a song without one', () => {
  const rows = run(60, song)
  for (const t of [40, 43, 45.5]) {
    const { ignition, light } = at(rows, t)
    assert.ok(ignition > .3 && ignition <= SONG_SHAPE.loudSun + .02, `open in the chorus at ${t} s (${ignition})`)
    assert.ok(light > .25, `the valley stays lit at ${t} s (${light})`)
  }
  assert.ok(at(rows, 54).ignition < .01 && at(rows, 54).light < .01, 'the breakdown returns to the eclipse')
  const steady = run(60, t => ({ bass: pulse(t, 0.4), mids: 0.16, highs: 0.12 }))
  assert.ok(steady.filter(r => r.t > 20).every(r => r.ignition > .3 && r.ignition < .5 && r.light > .25), 'no drop needed')
  const quiet = run(120, t => ({ bass: pulse(t, 0.2), mids: 0.12, highs: 0.02 }))
  assert.ok(quiet.every(r => r.ignition < .05 && r.light < .05), 'a quiet song keeps the eclipse, however long it plays')
})

test('a build opens the sun but keeps the valley dark until the drop', () => {
  const rows = run(46, song), late = at(rows, 29.5)
  assert.ok(late.ignition > .25 && late.light < .5 * late.ignition, `held back (${late.light} of ${late.ignition})`)
  const launch = rows.findIndex(r => r.wave > 0)
  assert.equal(rows[launch].heldLight, rows[launch - 1].light, 'the sweep starts from the light before the drop')
  assert.ok(rows[launch].heldLight < .2)
  assert.ok(at(rows, 32).light > .95, 'the drop lights everything')
  for (let i = 1; i < rows.length; i++) assert.ok(Math.abs(rows[i].light - rows[i-1].light) < .1, 'no one-frame flash')
  // A build inside an already loud song pulls the valley back too.
  const loud = run(60, t => ({ bass: pulse(t, 0.4), mids: 0.16 + (t > 40 ? .1 * (t - 40) / 20 : 0), highs: t > 40 ? .3 * (t - 40) / 20 : 0 }))
  assert.ok(at(loud, 59).build > .5 && at(loud, 59).light < .6 * at(loud, 38).light)
  assert.match(terrainFragment, /mix\(min\(heldLight,ignition\),ignition,/)
})

test('Reactivity scales the held light and turns it off at zero; reduced motion keeps it slow', () => {
  assert.ok(run(46, song, { reactivity: 0 }).every(r => r.ignition === 0 && r.light === 0 && r.heldLight === 0))
  assert.ok(Math.abs(at(run(46, song, { reactivity: .5 }), 45).ignition - .5 * at(run(46, song), 45).ignition) < .02)
  const reduced = run(46, song, { reduced: true })
  assert.ok(at(reduced, 45).ignition > .3)
  for (let i = 1; i < reduced.length; i++) assert.ok(Math.abs(reduced[i].light - reduced[i-1].light) < .006)
})

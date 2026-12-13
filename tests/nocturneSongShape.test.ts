import test from 'node:test'
import assert from 'node:assert/strict'
import { createMusicFeatureStore } from '../src/audio/musicFeatures.ts'
import { emptySixBands } from '../src/audio/signal.ts'
import { CYAN_WINDOW_EMISSION_CAP, createNocturneVisualState, updateNocturneVisualState } from '../src/scenes/nocturne/visualState.ts'
import { SONG_SHAPE, rainRate } from '../src/scenes/nocturne/songShape.ts'
import { STRUCTURE } from '../src/audio/music/structure.ts'

// Bloom's calibrated BR9 song as kneed levels, converted back to the raw six-band energies the
// shared analysis publishes: intro 0–14 s, build 14–30 s, drop at 30 s, breakdown from 46 s.
type Levels = { bass: number; mids: number; highs: number }
const pulse = (t: number, level: number) => level * (0.91 + 0.09 * Math.cos(2 * Math.PI * 2 * t))
const song = (t: number): Levels => t < 14 ? { bass: 0.23, mids: 0.12, highs: 0 }
  : t < 30 ? { bass: 0.24, mids: 0.12 + (0.05 * (t - 14)) / 16, highs: (0.25 * (t - 14)) / 16 }
  : t < 46 ? { bass: pulse(t, 0.41), mids: 0.15, highs: 0.08 }
  : { bass: 0.12, mids: 0.1, highs: 0 }
const raw = (k: number) => (0.18 * k) / (1 - k)
type Row = { t: number; groove: number; breakdown: number; build: number; surge: number; fogFar: number; gate: number; depth: number; rain: number; magenta: number; violet: number; bridge: number; panel: number; details: number; windows: number; windowMax: number }

function run(seconds: number, levels: (t: number) => Levels, options: { mode?: 'audio' | 'manual'; reactivity?: number; reduced?: boolean; activity?: number } = {}) {
  const store = createMusicFeatureStore(), state = createNocturneVisualState(), reader = store.reader
  const input: any = { session: 1, status: 'active', sampleRate: 48000, fftSize: 2048, events: [], sequence: 0, updatedAtSeconds: 0,
    energy: { low: 0, mid: 0, high: 0, overall: 0.3, six: emptySixBands() },
    context: { intensity: 0.3, brightness: 0, brightnessValid: false, activity: options.activity ?? 0 } }
  const rows: Row[] = []
  for (let frame = 1; frame <= seconds * 60; frame++) {
    const t = frame / 60, x = levels(t)
    Object.assign(input.energy.six, { bass: raw(x.bass), lowMids: raw(x.mids), highMids: raw(x.mids), presence: raw(x.highs), air: raw(x.highs) })
    input.updatedAtSeconds = t
    store.publish(input)
    updateNocturneVisualState(state, reader, options.mode ?? 'audio', { magenta: 0.5, cyan: 0.5, cyanPanel: 0.5, violet: 0.5 },
      options.reactivity ?? 1, options.reduced ?? false, 1 / 60, t)
    rows.push({ t, groove: state.song.groove, breakdown: state.song.breakdown, build: state.song.build, surge: state.song.surge, fogFar: state.atmosphere.fogFar, gate: state.atmosphere.level,
      depth: state.environment.depthLight, rain: rainRate(state.song), magenta: state.channels.magentaMain.level, violet: state.channels.violet.level,
      bridge: state.channels.bridge.level, panel: state.channels.cyanPanel.level, details: state.channels.cyanDetails.level, windows: state.instances.cyanWindows[0], windowMax: Math.max(...state.instances.cyanWindows) })
  }
  return rows
}
const at = (rows: Row[], t: number) => rows[Math.round(t * 60) - 1]

test('a build closes the fog, lifts the glow, quickens the rain and brightens the windows', () => {
  const rows = run(30, song)
  const intro = at(rows, 12), late = at(rows, 29.5)
  assert.ok(intro.build < 0.1, `quiet in the intro (${intro.build})`)
  assert.ok(late.build > 0.5, `building late in the build (${late.build})`)
  assert.ok(late.fogFar < intro.fogFar - 0.5 * SONG_SHAPE.fogPull, `the fog closes in (${intro.fogFar} → ${late.fogFar})`)
  assert.ok(late.gate > intro.gate + 0.5 * SONG_SHAPE.glowLift, 'the gate glow rises')
  assert.ok(late.rain > 1.4 && intro.rain < 1.1, `the rain quickens (${late.rain})`)
  assert.ok(late.windows > intro.windows + 0.5 * SONG_SHAPE.windowLift, 'the windows brighten')
  assert.ok(rows.every(r => r.windowMax <= CYAN_WINDOW_EMISSION_CAP + 1e-9), 'the windows stay under their cap')
  assert.ok(rows.every(r => r.surge === 0), 'no surge without a drop')
})

test('a drop blooms the glow and clears the fog once, softly, and it fades without strobing', () => {
  const rows = run(46, song)
  const start = rows.findIndex(r => r.surge > 0)
  assert.ok(start >= 0 && rows[start].t >= 30 && rows[start].t < 31.5, `the surge starts at the drop (${rows[start]?.t})`)
  const before = rows[start - 1], peak = rows.slice(start, start + 30).reduce((a, b) => (b.surge > a.surge ? b : a))
  assert.ok(peak.surge > 0.6, `a strong surge (${peak.surge})`)
  assert.ok(peak.t - rows[start].t < 0.3, 'it peaks within a fraction of a second')
  assert.ok(rows[start].surge < peak.surge * 0.5, 'with a soft attack, not a one-frame flash')
  assert.ok(peak.gate > before.gate + 0.15, `the gate glow blooms (${before.gate} → ${peak.gate})`)
  assert.ok(peak.depth > before.depth + 0.1, `the depth light blooms (${before.depth} → ${peak.depth})`)
  const cleared = at(rows, rows[start].t + 1)
  assert.ok(cleared.fogFar > at(rows, 12).fogFar + 5, `the fog clears past its resting distance (${cleared.fogFar})`)
  const fog = rows.slice(start, start + 60)
  assert.ok(fog.slice(1).every((r, i) => r.fogFar - fog[i].fogFar < 0.6), 'the fog moves out over time, not in one jump')
  // Once it starts falling it only falls: a single surge, not a flicker.
  const after = rows.slice(rows.indexOf(peak))
  assert.ok(after.slice(1).every((r, i) => r.surge <= after[i].surge + 1e-9), 'a single fall, no second flash')
  assert.ok(at(rows, 39).surge < 0.05, 'faded within ~9 s')
})

test('the drop never changes the neon fixtures; they keep following the music', () => {
  const withDrop = run(40, song)
  const jump = STRUCTURE.dropJump
  try {
    STRUCTURE.dropJump = Infinity // the same song, with drop detection switched off
    const noDrop = run(40, song)
    assert.ok(noDrop.every(r => r.surge === 0) && withDrop.some(r => r.surge > 0.6))
    for (const key of ['magenta', 'violet', 'bridge', 'panel', 'details'] as const)
      assert.ok(withDrop.every((r, i) => r[key] === noDrop[i][key]), `${key} is identical with and without the drop`)
  } finally { STRUCTURE.dropJump = jump }
})

test('Manual, Reactivity 0 and steady music never react; reduced motion keeps the build but no surge', () => {
  const manual = run(40, song, { mode: 'manual' })
  assert.ok(manual.every(r => r.build === 0 && r.surge === 0 && r.rain === 1), 'Manual is unchanged')
  const off = run(40, song, { reactivity: 0 })
  assert.ok(off.every(r => r.build === 0 && r.surge === 0), 'Reactivity 0 is unchanged')
  const steady = run(60, t => ({ bass: pulse(t, 0.4), mids: 0.16, highs: 0.12 }))
  assert.ok(steady.every(r => r.surge === 0) && Math.max(...steady.filter(r => r.t > 20).map(r => r.build)) < 0.2, 'steady music never builds or drops')
  const reduced = run(40, song, { reduced: true })
  assert.ok(reduced.every(r => r.surge === 0), 'no surge in reduced motion')
  assert.ok(at(reduced, 29.5).build > 0.5, 'the slow build response remains')
})

test('N3: a sustained groove needs activity and section energy, and respects motion controls', () => {
  const loud = () => ({ bass: .56, mids: .32, highs: .27 })
  const active = run(6, loud, { activity: .85 })
  assert.equal(at(active, .8).groove, 0)
  assert.ok(at(active, 5).groove > .9)
  assert.ok(run(6, loud).every(row => row.groove === 0))
  const quiet = () => ({ bass: .05, mids: .04, highs: .01 })
  assert.ok(run(6, quiet, { activity: .85 }).every(row => row.groove === 0))
  for (const option of [{ reduced: true }, { mode: 'manual' as const }, { reactivity: 0 }]) {
    assert.ok(run(6, loud, { activity: .85, ...option }).every(row => row.groove === 0))
  }
})

test('N3: a fall from the generated groove cools the street and slows the rain', () => {
  const rows = run(54, song, { activity: .85 })
  assert.ok(at(rows, 12).breakdown < .01)
  assert.ok(at(rows, 44).groove > .65)
  assert.ok(at(rows, 50).breakdown > .65)
  assert.ok(at(rows, 50).rain < .75)
  assert.ok(at(rows, 50).groove < .2)
})

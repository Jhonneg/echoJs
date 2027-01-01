import test from 'node:test'
import assert from 'node:assert/strict'
import { createMusicAnalysis } from '../src/audio/music/analysis.ts'
import { createMusicFeatureStore, type MusicFeaturesV1 } from '../src/audio/musicFeatures.ts'
import { createFlight, FLIGHT, type Flight, ROUTE, routeProgress, updateFlight } from '../src/scenes/starsector/flight.ts'
import { airframe, cockpitView } from '../src/scenes/starsector/cockpit.ts'
import { advanceRocks, asteroidField, ROCK_COUNT, ROCK_VERTICES, rockSpeed } from '../src/scenes/starsector/asteroids.ts'
import { createHype, HYPE, speedQuads, STREAK_COUNT, updateHype } from '../src/scenes/starsector/streaks.ts'
import { iceField, ICE_COUNT, VERTICES_PER_SHARD } from '../src/scenes/starsector/glacialis.ts'
import { createResonance, recordResonance, RESONANCE } from '../src/scenes/starsector/resonance.ts'

const center = { x: 0, y: 0 }
const base = createMusicFeatureStore().reader.read()
// Kneed structure levels (as Bloom's calibrated BR9 song) converted back to the raw six-band
// energies Starsector reads.
type Kneed = { bass: number; mids: number; highs: number }
const raw = (k: number) => (0.18 * k) / (1 - k)
const sixBands = (x: Kneed) => ({
  subBass: 0, bass: raw(x.bass), lowMids: raw(x.mids), highMids: raw(x.mids), presence: raw(x.highs), air: raw(x.highs),
})

function passage(hz = 60) {
  const s = createFlight()
  let frame = 0, sequence = 0
  const phases: string[] = []
  function play(
    seconds: number,
    level: number,
    options: { busy?: boolean; session?: number; gain?: number; stale?: boolean; reduced?: boolean; six?: Kneed } = {}
  ) {
    const k = options.six
    for (let i = 0; i < Math.round(seconds * hz); i++) {
      const now = ++frame / hz
      const hit = options.busy && frame % (hz / 5) === 0
      const band = sequence % 2 ? 'high' : 'low'
      const v: MusicFeaturesV1 = {
        ...base,
        events: hit ? [{ band, session: 1, sequence: ++sequence, timeSeconds: now, emittedAtSeconds: now, strength: 0.25 }] : [],
        sequence,
        status: 'active',
        updatedAtSeconds: options.stale ? now - 1 : now,
        frame,
        session: options.session ?? 1,
        energy: { ...base.energy, overall: level, six: k ? sixBands(k) : base.energy.six },
        context: { ...base.context, activity: options.busy ? 1 : 0, intensity: level },
      }
      const before = s.phase
      updateFlight(s, v, now, 1 / hz, options.gain ?? 1, !!options.reduced, center)
      if (before !== s.phase) phases.push(s.phase)
    }
  }
  return { s, play, phases }
}

test('a sustained layered rhythm drives the flight but never charges the drive', () => {
  // Exercise the actual energy, event and context producers with synthetic spectra.
  for (const hz of [30, 60, 120])
    for (const bpm of [90, 125, 155]) {
      const music = createMusicAnalysis()
      const bins = new Float32Array(1024).fill(-Infinity)
      const s = createFlight()
      const phases: string[] = []
      const power: number[] = []
      const period = 60 / bpm
      const label = bpm + ' BPM at ' + hz + ' Hz'
      for (let i = 0; i < 25 * hz; i++) {
        const t = i / hz
        const pulse = t >= 1 && t < 13 && (((t - 1) / period + 1e-6) % 1) * period < 0.105
        bins[4] = bins[15] = pulse ? -26 : -Infinity
        const subdivision = period / (bpm === 90 ? 3 : 2)
        bins[250] = t >= 1 && t < 13 && (t - 1 + 1e-6) % subdivision < 0.09 ? -26 : -Infinity
        music.update(bins, 48000, 2048, t * 1000, true)
        const phase = s.phase
        updateFlight(s, music.reader.read(), t, 1 / hz, 1, false, center)
        if (phase !== s.phase) phases.push(s.phase)
        if (t > 4 && t < 13) power.push(s.thrust)
        // Only the structure layer's build reading (slight as the groove starts) can lift the gauge.
        assert.ok(s.charge < 0.1 && s.warp < 0.02, label)
      }
      assert.deepEqual(phases, [], label)
      assert.ok(Math.max(...power) - Math.min(...power) > 0.16, 'groove must modulate flight: ' + label)
      assert.ok(s.detector.lastBeat > 12, 'the groove was heard: ' + label)
      assert.equal(s.region, 0)
    }
})

test('flat sections, a single full-scale hit and quiet builds never launch', () => {
  for (const hz of [30, 60, 120]) {
    const { s, play, phases } = passage(hz)
    play(6, 0.03)
    play(0.22, 1)
    play(4, 0.03)
    for (let i = 1; i <= 8; i++) play(1, 0.03 + i * 0.008)
    assert.ok(s.build > 0 && s.charge === 0)
    assert.deepEqual(phases, [])
    const steady = passage(hz)
    steady.play(15, 0.7)
    assert.deepEqual(steady.phases, [])
  }
})

test('a louder section or a short flurry cannot launch on its own', () => {
  for (const hz of [30, 60, 120]) {
    const { s, play, phases } = passage(hz)
    play(6, 0.04)
    play(10, 0.55)
    play(2.5, 0.55, { busy: true })
    play(4, 0.55)
    assert.deepEqual(phases, [])
    play(5, 0.55, { busy: true })
    play(5, 0.55)
    assert.deepEqual(phases, [])
    assert.equal(s.charge, 0)
    assert.equal(s.region, 0)
  }
})

test('steady unison beats and fast bass alone stay in cruise even with high activity', () => {
  for (const layered of [false, true]) {
    const music = createMusicAnalysis()
    const bins = new Float32Array(1024).fill(-Infinity)
    const s = createFlight()
    for (let frame = 0; frame < 1200; frame++) {
      const t = frame / 60
      bins[4] = frame % (layered ? 30 : 12) < 6 ? -26 : -Infinity
      if (layered) bins[15] = bins[250] = bins[4]
      music.update(bins, 48000, 2048, t * 1000, true)
      updateFlight(s, music.reader.read(), t, 1 / 60, 1, false, center)
      assert.equal(s.phase, 'cruise')
      assert.equal(s.charge, 0)
    }
    assert.ok(s.detector.lastBeat > 19)
  }
})

test('quiet playback traverses all five regions, silence coasts in place', () => {
  const { s, play } = passage()
  play(87, 0.008)
  assert.ok(Math.abs(s.vesper - 0.5) < 0.001)
  const time = s.routeTime,
    distance = s.distance
  play(10, 0)
  assert.equal(s.routeTime, time)
  assert.ok(s.distance > distance)
  play(3.1, 0.008)
  assert.equal(s.vesper, 1)
  play(86.9, 0.008)
  assert.ok(Math.abs(s.vesper - 0.5) < 0.01 && Math.abs(s.glacialis - 0.5) < 0.01)
  play(3.1, 0.008)
  assert.equal(s.region, 2)
  assert.equal(s.glacialis, 1)
  assert.equal(s.vesper, 0)
  play(86.9, 0.008)
  assert.ok(Math.abs(s.glacialis - 0.5) < 0.01 && Math.abs(s.abyss - 0.5) < 0.01)
  play(3.1, 0.008)
  assert.equal(s.region, 3)
  assert.equal(s.visibleRegion, 3)
  assert.equal(s.abyss, 1)
  play(87 - s.routeTime, 0.008)
  assert.ok(Math.abs(s.abyss - 0.5) < 0.01 && Math.abs(s.shell - 0.5) < 0.01)
  play(3.1, 0.008)
  assert.equal(s.region, 4)
  assert.equal(s.visibleRegion, 4)
  assert.equal(s.shell, 1)
  assert.equal(s.abyss, 0)
  play(90, 0.008)
  assert.equal(s.region, 0)
  assert.equal(s.shell, 0)
  assert.equal(s.vesper, 0)
  assert.equal(s.abyss, 0)
  assert.equal(s.glacialis, 0)
})

test('successive drops at the hype reveal Vesper, Glacialis, The Abyss, The Shell and Aurelia exactly once each', () => {
  for (const hz of [30, 60, 120]) {
    // Near-silence, then a drop every 36 s that lasts 10 s.
    const rows = structured(t => (t >= 30 && (t - 30) % 36 < 10 ? drop(t) : hush), 30 + 5 * 36, hz)
    const entered = (phase: string) => rows.filter((r, i) => i && r.phase === phase && rows[i - 1].phase !== phase)
    const ignitions = entered('ignition')
    assert.equal(ignitions.length, 5, `${hz} Hz: one jump per drop`)
    ignitions.forEach((r, i) => {
      const at = 30 + i * 36
      assert.ok(r.t > at && r.t < at + FLIGHT.hypeWindow + 0.5, `${hz} Hz: jump ${i} with its drop (${r.t})`)
    })
    assert.deepEqual(entered('recovery').map(r => r.region), [1, 2, 3, 4, 0], `${hz} Hz: route order`)
  }
})

test('unbroken busy music never charges or jumps, and cannot trap the ship', () => {
  for (const hz of [30, 60, 120]) {
    const s = createFlight()
    let arrivals = 0,
      activeKicks = 0
    let sequence = 0
    for (let frame = 0; frame < 145 * hz; frame++) {
      const now = frame / hz
      const pulse = frame % Math.round(hz / 3) === 0
      const events = pulse || frame % Math.round(hz / 3) === Math.round(hz / 6)
        ? [
            {
              session: 1,
              sequence: ++sequence,
              band: pulse ? 'low' as const : 'high' as const,
              timeSeconds: now,
              emittedAtSeconds: now,
              strength: 0.31,
            },
          ]
        : []
      const v: MusicFeaturesV1 = {
        ...base,
        status: 'active',
        session: 1,
        frame,
        updatedAtSeconds: now,
        events,
        sequence,
        energy: { ...base.energy, overall: 0.35 },
        context: { ...base.context, intensity: 0.35, activity: 1 },
      }
      const previous = s.phase, region = s.region
      updateFlight(s, v, now, 1 / hz, 1, false, center)
      assert.equal(s.charge, 0)
      assert.equal(s.warp, 0)
      if (s.region !== region) arrivals++
      if (pulse && s.waveAge === 0) activeKicks++
      if (s.phase !== previous) assert.ok(s.phase === 'cruise' || s.phase === 'recovery', s.phase)
    }
    // The route arrives on schedule.
    assert.equal(arrivals, 1)
    assert.equal(s.region, 1)
    assert.ok(activeKicks > 300)
  }
})

test('Glacialis keeps its composition and stops local motion in reduced mode', () => {
  const { s, play } = passage()
  play(183, 0.035, { reduced: true })
  assert.equal(s.glacialis, 1)
  assert.equal(s.clock, 0)
  assert.equal(s.distance, 0)
  const field = iceField()
  assert.deepEqual(field, iceField())
  const count = ICE_COUNT * VERTICES_PER_SHARD
  assert.equal(field.positions.length, count * 3)
  assert.equal(field.placements.length, count * 4)
  assert.ok(field.positions.every(Number.isFinite))
  for (let i = 0; i < count; i++) {
    const start = Math.floor(i / VERTICES_PER_SHARD) * VERTICES_PER_SHARD
    for (let k = 0; k < 4; k++) assert.equal(field.placements[i * 4 + k], field.placements[start * 4 + k])
  }
})

test('stale frames, disabled gain and new sources cancel an unfinished jump', () => {
  for (const options of [{ stale: true }, { gain: 0 }, { session: 2 }]) {
    const { s, play } = passage()
    play(30, 0.03, { six: hush })
    play(5, 0.6, { six: drop(0) })
    assert.equal(s.phase, 'tunnel')
    play(4, 0.6, { ...options, six: drop(0) })
    assert.equal(s.phase, 'cruise')
    assert.equal(s.region, 0)
    assert.ok(s.warp < 0.001 && s.charge < 0.001)
    assert.equal(s.waveStrength, 0)
  }
})

test('reduced motion freezes travel and skips jumps but retains light and gradual destinations', () => {
  const { s, play } = passage()
  play(8, 0.04, { reduced: true })
  play(79, 0.4, { reduced: true })
  assert.equal(s.phase, 'cruise')
  assert.ok(s.vesper > 0.45 && s.intensity > 0.5)
  assert.deepEqual([s.clock, s.distance, s.run, s.charge, s.warp], [0, 0, 0, 0, 0])
})

test('fresh accents hit once, with no history replay on mount or session change', () => {
  const s = createFlight()
  const v = {
    ...base,
    session: 1,
    status: 'active' as const,
    updatedAtSeconds: 1,
    sequence: 3,
    events: (['low', 'mid', 'high'] as const).map((band, i) => ({
      session: 1,
      band,
      sequence: i + 1,
      timeSeconds: 1,
      emittedAtSeconds: 1,
      strength: 0.25,
    })),
  }
  updateFlight(s, { ...v, sequence: 0, events: [] }, 1, 1 / 60, 1, false, center)
  updateFlight(s, v, 1.05, 0.05, 1, false, center)
  assert.deepEqual([s.kick, s.ping, s.spark], [0.75, 0.75, 0.75])
  assert.ok(s.bassPulse > 0.6 && s.waveStrength > 0.8)
  assert.equal(s.waveAge, 0)
  updateFlight(s, v, 1.1, 0.05, 1, false, center)
  assert.ok(s.kick < 0.75 && s.ping < 0.75 && s.spark < 0.75)
  assert.equal(s.waveAge, 0.05)
  updateFlight(s, { ...v, session: 2 }, 1.2, 0.1, 1, false, center)
  assert.deepEqual([s.kick, s.ping, s.spark], [0, 0, 0])
  const mounted = createFlight()
  updateFlight(mounted, v, 1, 0.05, 1, false, center)
  assert.equal(mounted.kick, 0)
})

test('the airframe and speed quads have finite matching vertex attributes', () => {
  const { positions, finishes } = airframe()
  assert.equal(positions.length / 3, finishes.length / 4)
  assert.equal(positions.length % 9, 0)
  const quads = speedQuads()
  assert.equal(quads.length, (STREAK_COUNT + ROCK_COUNT) * 6 * 4)
  for (const data of [positions, finishes, quads]) assert.ok(data.every(Number.isFinite))
  // Every blur follows its own rock.
  const { placements } = asteroidField()
  for (let i = 0; i < ROCK_COUNT; i++) {
    const rock = placements.subarray(4 * ROCK_VERTICES * i)
    for (let k = 0; k < 6; k++) {
      const quad = quads.subarray(((STREAK_COUNT + i) * 6 + k) * 4)
      assert.deepEqual([quad[0], quad[1], quad[2]], [rock[0], rock[1], rock[3]])
    }
  }
})

test('each instrument band attacks immediately and clears before another 155 BPM hit', () => {
  const bins = new Float32Array(1024)
  for (const hz of [30, 60, 120]) {
    for (const [index, bin] of [2, 4, 15, 60, 180, 360].entries()) {
      const music = createMusicAnalysis()
      const s = createFlight()
      const label = 'band ' + index + ' at ' + hz + ' Hz'
      let peak = 0
      for (let i = 0; i / hz < 1 + 60 / 155; i++) {
        const now = i / hz
        bins.fill(-Infinity)
        if (now >= 1 && now < 1.105) bins[bin] = -30
        music.update(bins, 48000, 2048, now * 1000, true)
        updateFlight(s, music.reader.read(), now, 1 / hz, 1, false, center)
        if (i === hz) {
          assert.ok(s.meters[index] > 0.3, label)
          assert.equal(s.bassPulse > 0, index < 2, label)
          assert.equal(s.iceLight > 0, index < 2, label)
          assert.equal(s.tailLight > 0, index >= 4, label)
        }
        peak = Math.max(peak, s.meters[index])
        assert.ok(
          s.meters.every((value, j) => j === index || value === 0),
          label
        )
      }
      assert.ok(peak > 0.6 && s.meters[index] < peak * 0.09, label)
      assert.equal(s.waveStrength > 0, index < 2, label)
      assert.equal(s.phase, 'cruise')
    }
  }
})

test('a confirmed kick starts one pulse, suppressed on pause and in reduced motion', () => {
  const music = createMusicAnalysis()
  const bins = new Float32Array(1024).fill(-Infinity)
  const normal = createFlight(),
    reduced = createFlight()
  let fired = false
  for (let i = 0; i < 90; i++) {
    const now = i / 60
    bins[4] = i >= 60 && i < 68 ? -26 : -Infinity
    music.update(bins, 48000, 2048, now * 1000, i < 71)
    const view = music.reader.read()
    updateFlight(normal, view, now, 1 / 60, 1, false, center)
    updateFlight(reduced, view, now, 1 / 60, 1, true, center)
    if (!fired && view.events.length) {
      assert.equal(normal.waveAge, 0)
      assert.ok(normal.bassPulse > 0.75)
      fired = true
    } else if (fired) assert.ok(normal.waveAge > 0)
    if (i >= 71) {
      assert.equal(normal.bassPulse, 0)
      assert.equal(normal.waveStrength, 0)
      assert.ok(normal.meters.every((x) => x === 0))
    }
    assert.equal(reduced.waveStrength, 0)
    assert.equal(reduced.kick, 0)
  }
  assert.ok(fired)
})

test('each cockpit display joins a recessed well and the route projection matches the center glass', () => {
  const { positions, finishes } = airframe()
  const glass = new Set<string>()
  const recessed = new Set<string>()
  const mapY: number[] = []
  const panels = new Set<number>()
  for (let i = 0; i < positions.length; i += 9) {
    const nearest = Math.min(-positions[i + 2], -positions[i + 5], -positions[i + 8])
    for (let j = i; j < i + 9; j += 3) {
      const [x, y, z] = positions.subarray(j, j + 3)
      const point = [x, y, z].join(',')
      if (-z > nearest) recessed.add(point)
      if (finishes[(j / 3) * 4 + 3] >= 0) continue
      glass.add(point)
      const panel = Math.abs(x / z) < 0.25 ? 0 : Math.sign(x)
      panels.add(panel)
      if (panel === 0) {
        assert.ok(Math.abs(-z - cockpitView.mapDepth) < 1e-6)
        mapY.push(0.5 + y / (2 * z))
      }
    }
  }
  assert.deepEqual(panels, new Set([-1, 0, 1]))
  for (const point of glass) assert.ok(recessed.has(point), point)
  const centerY = (Math.min(...mapY) + Math.max(...mapY)) / 2
  assert.ok(Math.abs(centerY - cockpitView.mapCenter) < 1e-6)
})

test('all 38 full-scale cockpit bars fit between the sloping screen rails', () => {
  const { positions, finishes } = airframe()
  const bars = new Set<number>()
  for (let i = 0; i < positions.length / 3; i++) {
    const lamp = finishes[i * 4 + 3]
    if (lamp < 10) continue
    bars.add(lamp)
    const depth = -positions[i * 3 + 2]
    const x = Math.abs(positions[i * 3]) / depth
    const y = positions[i * 3 + 1] / depth
    const t = (x - 0.358) / 0.28
    const bottom = -0.748 + 0.061 * t
    const top = -0.612 + 0.093 * t
    assert.ok(t > 0 && t < 1)
    assert.ok(y >= bottom + 0.011 && y <= top - 0.011)
  }
  assert.equal(bars.size, 38)
})

test('route marker tracks cruise, waits for commitment and reaches the next stop before exit', () => {
  const s = createFlight()
  s.routeTime = FLIGHT.passage / 3
  assert.equal(routeProgress(s), 1 / 3)
  s.phase = 'charge'
  s.charge = 0.98
  assert.equal(routeProgress(s), 1 / 3)
  let previous = routeProgress(s)
  for (const phase of ['ignition', 'tunnel'] as const) {
    s.phase = phase
    const duration = phase === 'ignition' ? FLIGHT.ignition : FLIGHT.maximumTunnel
    for (let frame = 0; frame <= duration * 60; frame++) {
      s.elapsed = frame / 60
      const progress = routeProgress(s)
      assert.ok(progress >= previous && progress <= 1)
      if (phase === 'tunnel' && s.elapsed >= FLIGHT.minimumTunnel) assert.equal(progress, 1)
      previous = progress
    }
  }
  s.phase = 'exit'
  s.routeTime = 0
  assert.equal(routeProgress(s), 0)
})

// Song structure. Kneed levels from Bloom's calibrated BR9 song, converted back to the raw
// six-band energies Starsector reads. No onset events and no activity: the groove path stays idle.
function structured(levels: (t: number) => Kneed, seconds: number, hz = 60) {
  const s = createFlight()
  const rows: { t: number; phase: string; charge: number; warp: number; region: number; field: number; drops: number }[] = []
  for (let frame = 1; frame <= seconds * hz; frame++) {
    const now = frame / hz, x = levels(now)
    const v: MusicFeaturesV1 = {
      ...base,
      status: 'active',
      updatedAtSeconds: now,
      frame,
      session: 1,
      energy: {
        ...base.energy,
        overall: 0.05,
        six: sixBands(x),
      },
      context: { ...base.context, intensity: 0.05 },
    }
    updateFlight(s, v, now, 1 / hz, 1, false, center)
    rows.push({ t: now, phase: s.phase, charge: s.charge, warp: s.warp, region: s.region, field: s.structure.section, drops: s.structure.drops })
  }
  return rows
}
const pulse = (t: number, level: number) => level * (0.91 + 0.09 * Math.cos(2 * Math.PI * 2 * t))
const intro = { bass: 0.23, mids: 0.12, highs: 0 }
const riser = (t: number) => ({ bass: 0.24, mids: 0.12 + (0.05 * (t - 14)) / 16, highs: (0.25 * (t - 14)) / 16 })
const drop = (t: number) => ({ bass: pulse(t, 0.41), mids: 0.15, highs: 0.08 })
const hush = { bass: 0.1, mids: 0.1, highs: 0 }

test('a build charges the drive and holds it until the drop launches the jump', () => {
  const rows = structured(t => (t < 14 ? intro : t < 30 ? riser(t) : drop(t)), 40)
  const first = (phase: string) => rows.find(r => r.phase === phase)
  const charge = first('charge'), ignition = first('ignition'), tunnel = first('tunnel')
  assert.ok(charge && charge.t > 14 && charge.t < 30, `the build starts a charge (${charge?.t})`)
  assert.ok(ignition && ignition.t >= 30 && ignition.t < 31.5, `the drop launches (${ignition?.t})`)
  const held = rows.filter(r => r.t > charge.t && r.t < 30)
  assert.ok(held.every(r => r.phase === 'charge' && r.charge <= FLIGHT.chargeCap + 1e-9), 'the charge holds short of full')
  assert.ok(Math.max(...held.map(r => r.charge)) > 0.85, 'the charge reaches the hold')
  assert.ok(tunnel && tunnel.t - ignition.t >= FLIGHT.ignition - 0.02, 'ignition runs its full length')
  const launch = rows.filter(r => r.t >= ignition.t - 0.1 && r.t <= tunnel.t)
  assert.ok(launch.slice(1).every((r, i) => Math.abs(r.charge - launch[i].charge) < 0.03), 'the charge climbs from the hold to full')
  assert.ok(held.every(r => r.warp <= FLIGHT.heldWarp + 1e-9), `the tunnel stays mostly closed while the build holds (${Math.max(...held.map(r => r.warp))})`)
  assert.ok(launch.slice(1).every((r, i) => Math.abs(r.warp - launch[i].warp) < 0.03), 'the drop opens the tunnel without a jump cut')
  assert.equal(tunnel.warp, 1, 'fully open in the tunnel')
  assert.equal(rows.at(-1)!.region, 1, 'the jump arrives at Vesper')
})

test('a drop alone launches smoothly from cruise once FIELD reaches the hype, and a build without a drop lets go', () => {
  const sudden = structured(t => (t < 30 ? hush : drop(t)), 36)
  const ignition = sudden.find(r => r.phase === 'ignition')
  const dropped = sudden.find(r => r.drops)
  assert.ok(dropped && dropped.t >= 30 && dropped.field < FLIGHT.hype, `the drop comes before the hype (${dropped?.field})`)
  assert.ok(ignition && ignition.t - dropped.t < FLIGHT.hypeWindow, `the jump waits for the hype (${ignition?.t})`)
  assert.ok(ignition.field >= FLIGHT.hype && sudden[sudden.indexOf(ignition) - 1].field < FLIGHT.hype, 'launching as FIELD reaches it')
  assert.ok(!sudden.some(r => r.t < ignition.t && r.phase === 'charge'), 'no build, so no charge first')
  const steps = (key: 'warp' | 'charge') => Math.max(...sudden.slice(1).map((r, i) => Math.abs(r[key] - sudden[i][key])))
  assert.ok(steps('warp') < 0.03, 'the tunnel grows from the current view without a jump cut')
  assert.ok(steps('charge') < 0.03, 'the drive readout climbs to full instead of snapping')
  assert.ok(sudden.find(r => r.t > ignition.t)!.charge < 0.5, 'the charge starts low when there was no build')

  const fade = structured(t => (t < 14 ? intro : t < 30 ? riser(t) : intro), 50)
  assert.ok(fade.some(r => r.phase === 'charge'), 'the build charges')
  assert.ok(!fade.some(r => r.phase === 'ignition'), 'no drop, no jump')
  assert.equal(fade.at(-1)!.phase, 'cruise', 'the charge is released')
  assert.ok(fade.at(-1)!.charge < 0.05, 'and drains away')
})

test('only a drop at the hype jumps: not an early drop, nor a bass entrance at low FIELD', () => {
  // A drop 8 s in: FIELD is still measured against the starting reference and needs over 5 s to
  // reach the hype, past the window.
  const early = structured(t => (t < 8 ? intro : drop(t)), 20)
  assert.ok(early.some(r => r.drops), 'the early drop is detected')
  assert.ok(!early.some(r => r.phase === 'ignition'), 'but does not jump')
  // Intro, build, drop at 30 s, breakdown from 46 s, a second build from 62 s whose bass entrance
  // reads as a drop at low FIELD, and the real second drop at 78 s.
  const song = (t: number) =>
    t < 14 ? intro : t < 30 ? riser(t) : t < 46 ? drop(t) : t < 62 ? { bass: 0.12, mids: 0.12, highs: 0.03 } : t < 78 ? riser(t - 48) : drop(t)
  for (const hz of [30, 60, 120]) {
    const rows = structured(song, 94, hz)
    const drops = rows.filter((r, i) => i && r.drops > rows[i - 1].drops)
    assert.ok(drops.some(r => r.t > 62 && r.t < 66 && r.field < 0.2), `${hz} Hz: the second build's bass entrance reads as a drop`)
    const ignitions = rows.filter((r, i) => i && r.phase === 'ignition' && rows[i - 1].phase !== 'ignition')
    assert.deepEqual(ignitions.map(r => Math.floor(r.t / 16)), [1, 4], `${hz} Hz: jumps at 30 s and 78 s only (${ignitions.map(r => r.t)})`)
    assert.ok(ignitions.every(r => r.field >= FLIGHT.hype))
  }
})

test('the resonance trace samples at a fixed rate, marks each drop once and clears for a new source', () => {
  for (const hz of [30, 60, 144]) {
    const s = createFlight(), r = createResonance()
    s.session = 1
    const heads: number[] = []
    for (let frame = 1; frame <= 20 * hz; frame++) {
      const t = frame / hz
      s.structure.section = t / 20
      s.structure.build = t > 8 && t < 12 ? 0.8 : 0
      if (frame === Math.round(12 * hz)) s.structure.drops = 1
      recordResonance(r, s, 1 / hz)
      if (frame % hz === 0) heads.push(r.head)
    }
    const samples = heads.at(-1)! // started at head 0
    assert.ok(Math.abs(samples - 20 / RESONANCE.interval) <= 1, `${hz} Hz: one sample per interval (${samples})`)
    assert.equal(r.rupture.reduce((a, b) => a + b, 0), 1, `${hz} Hz: one rupture marker`)
    assert.ok(Math.abs(r.field[r.head] - 1) < 0.02 && Math.abs(Math.max(...r.pressure) - 0.8) < 1e-6, `${hz} Hz: field and pressure recorded`)
    s.session = 2
    recordResonance(r, s, 1 / hz)
    assert.ok(r.field.every(v => v === 0) && r.rupture.every(v => v === 0), `${hz} Hz: a new source clears the trace`)
  }
  const r = createResonance(), s = createFlight()
  recordResonance(r, s, 30)
  assert.ok(r.head <= Math.ceil(0.25 / RESONANCE.interval), 'a long stall adds at most a few samples')
})

test('the resonance panel appears with sound, stays through short gaps and fades out in silence', () => {
  for (const hz of [30, 60, 144]) {
    const s = createFlight(), r = createResonance()
    const run = (seconds: number, level: number) => {
      s.meters.fill(level)
      for (let i = 0; i < Math.round(seconds * hz); i++) recordResonance(r, s, 1 / hz)
      return r.shown
    }
    assert.equal(run(5, 0), 0, 'nothing before the music')
    assert.equal(run(1, 0.2), 1)
    assert.equal(run(1.5, 0), 1, 'a short gap keeps it')
    run(1, 0.2)
    const fading = run(2.7, 0)
    assert.ok(fading > 0.2 && fading < 0.8, `${hz} Hz: fades gradually (${fading})`)
    assert.equal(run(1.5, 0), 0)
    assert.equal(run(1, 0.2), 1, 'and returns')
  }
})

// Held band levels: FIELD reads the first as a full section and the second as calm.
const loud = { bass: 0.7, mids: 0.6, highs: 0.5 }
const calm = { bass: 0.06, mids: 0.05, highs: 0.04 }
const flying = (depths: Float32Array) => depths.filter(z => z > 0).length

test('a loud section sends rocks rushing past with a steady view, and calm music clears them again', () => {
  for (const hz of [30, 60, 120]) {
    const { s, play } = passage(hz)
    s.phase = 'recovery'
    play(12, 0.4, { six: loud })
    assert.ok(s.rush > 0.95 && s.hype.level > 0.95 && s.speed > 1)
    const start = s.run
    for (let i = 0; i < hz * 4; i++) {
      play(1 / hz, 0.4, { six: loud })
      assert.equal(s.lookX, 0)
      assert.equal(s.lookY, 0)
      assert.equal(s.warp, 0)
    }
    assert.ok(Math.abs((s.run - start) / 4 - rockSpeed(1)) < 0.2)
    const count = flying(s.rockDepths)
    assert.ok(count > ROCK_COUNT * 0.4 && count < ROCK_COUNT * 0.9, `${count} rocks`)
    play(35, 0.03, { six: calm })
    assert.ok(s.rush < 0.02 && s.hype.level < 0.02)
    assert.equal(flying(s.rockDepths), 0)
  }
})

test('the same FIELD with and without fast beats gives the same rush', () => {
  for (const hz of [30, 60, 120]) {
    const [steady, busy] = [false, true].map(beats => {
      const { s, play } = passage(hz)
      s.phase = 'recovery'
      const rush: number[] = []
      for (let i = 0; i < 10; i++) {
        play(1, 0.4, { six: loud, busy: beats })
        rush.push(s.rush)
      }
      return { rush, run: s.run, rocks: flying(s.rockDepths) }
    })
    assert.ok(steady.rush[9] > 0.9)
    assert.deepEqual(busy, steady)
  }
})

test('calm music has no rocks and no streaks', () => {
  for (const hz of [30, 60, 120]) {
    const { s, play } = passage(hz)
    for (let i = 0; i < 30; i++) {
      play(1, 0.05, { six: calm, busy: true })
      assert.ok(s.rush <= 0.16)
      assert.equal(s.hype.level, 0)
      assert.equal(s.hype.offset, 0)
      assert.equal(flying(s.rockDepths), 0)
    }
  }
})

test('interruptions clear the rush, rocks, streaks and kick response', () => {
  for (const option of [{ reduced: true }, { session: 2 }, { stale: true }, { gain: 0 }]) {
    const { s, play } = passage()
    s.phase = 'recovery'
    play(6, 0.35, { busy: true, six: loud })
    assert.ok(s.kick > 0 && s.rush > 0 && s.hype.level > 0 && flying(s.rockDepths) > 0)
    play(1 / 60, 0.35, { ...option, six: loud })
    assert.equal(s.kick, 0)
    assert.equal(s.waveStrength, 0)
    // A new source is read from its first frame; nothing carries over from the old one.
    assert.ok(s.rush < 0.02)
    if (!('session' in option)) assert.equal(s.rush, 0)
    assert.equal(s.hype.level, 0)
    assert.equal(s.hype.on, false)
    assert.equal(flying(s.rockDepths), 0)
  }
})

test('rocks have complete faces, stay small and leave the middle of the window clear', () => {
  const { positions, placements } = asteroidField()
  assert.equal(positions.length, ROCK_COUNT * ROCK_VERTICES * 3)
  assert.equal(placements.length, ROCK_COUNT * ROCK_VERTICES * 4)
  assert.ok(positions.every(Number.isFinite) && placements.every(Number.isFinite))
  for (let i = 0; i < ROCK_COUNT; i++) {
    const start = 4 * ROCK_VERTICES * i
    const x = placements[start], size = placements[start + 3]
    const radius = Math.hypot(x, placements[start + 1])
    assert.ok(radius >= 0.55 && size < radius * 0.1, `rock ${i}: ${radius}, ${size}`)
    for (let j = 1; j < ROCK_VERTICES; j++) {
      assert.equal(placements[start + 4 * j], x)
      assert.equal(placements[start + 4 * j + 3], size)
    }
  }
})

test('more density admits more rocks, and none at zero', () => {
  const admitted = [0, 0.2, 0.65, 1].map(density => {
    const depths = new Float32Array(ROCK_COUNT)
    // One field length, short of any rock reaching the ship.
    for (let run = 0; run < 5.9; run += 0.05) advanceRocks(depths, run, 0.05, density)
    return flying(depths)
  })
  assert.equal(admitted[0], 0)
  assert.ok(admitted[1] > 0 && admitted[2] > admitted[1] && admitted[3] > admitted[2], String(admitted))
  assert.ok(admitted[3] > ROCK_COUNT * 0.95)
})

test('streaks come on after FIELD holds at 60% and stay until it falls below 50%', () => {
  for (const hz of [30, 60, 120]) {
    const h = createHype()
    const play = (seconds: number, section: number, gain = 1) => {
      for (let i = 0; i < Math.round(seconds * hz); i++) updateHype(h, section, 1 / hz, gain)
    }
    play(5, 0.59)
    assert.deepEqual(h, createHype())
    play(HYPE.hold - 0.1, HYPE.on)
    assert.equal(h.on, false, 'not before the hold')
    assert.equal(h.level, 0)
    play(0.2, HYPE.on)
    assert.equal(h.on, true)
    play(0.5, 0.55)
    assert.ok(h.on && h.level > 0.2 && h.level < 0.5, 'they fade in')
    play(8, 0.55)
    assert.ok(h.level > 0.99 && h.level <= 1)
    const { offset } = h
    updateHype(h, 0.55, 1 / hz, 1)
    assert.ok(h.offset !== offset && h.offset >= 0 && h.offset < 1)
    play(1.5, 0.45)
    assert.equal(h.on, false)
    assert.ok(h.level > 0.3 && h.level < 0.45, 'and fade out')
    play(20, 0.45)
    assert.ok(h.level < 0.001)
    play(5, 1, 0.5)
    assert.ok(h.level > 0.4 && h.level <= 0.5, 'reactivity scales them')
    const stopped = h.offset
    updateHype(h, 1, 1 / hz, 0)
    assert.deepEqual(h, { held: 0, on: false, level: 0, offset: stopped })
  }
})

test('brief spikes never bring the streaks', () => {
  for (const hz of [30, 60, 120]) {
    const h = createHype()
    // The owner's capture: FIELD jumping to full for under a second at a time, eight times.
    for (let i = 0; i < 10 * hz; i++) {
      updateHype(h, (i / hz) % 1.2 < 0.9 ? 1 : 0.1, 1 / hz, 1)
      assert.equal(h.on, false)
      assert.equal(h.level, 0)
    }
  }
})

test('a drop alone moves nothing', () => {
  for (const hz of [30, 60, 120]) {
    const [plain, dropped] = [false, true].map(drop => {
      const { s, play } = passage(hz)
      s.phase = 'recovery'
      play(5, 0.05, { six: calm })
      for (let i = 0; i < 3 * hz; i++) {
        if (drop) s.structure.drop = 1
        play(1 / hz, 0.05, { six: calm })
      }
      return s
    })
    assert.ok(dropped.structure.drop > 0.9)
    assert.equal(dropped.rush, plain.rush)
    assert.equal(dropped.run, plain.run)
    assert.deepEqual(dropped.hype, plain.hype)
    assert.equal(flying(dropped.rockDepths), 0)
  }
})

test('rocks enter only at the far plane and finish their passes after the music calms', () => {
  for (const hz of [30, 60, 120]) {
    const { s, play } = passage(hz)
    s.phase = 'recovery'
    const step = rockSpeed(1) / hz + 1e-5
    let arrivals = 0
    for (let i = 0; i < hz * 45; i++) {
      const before = s.rockDepths.slice()
      const music = i < hz * 10 ? { six: loud } : { six: calm }
      play(1 / hz, 0.35, music)
      for (const [j, depth] of s.rockDepths.entries()) {
        if (depth > before[j]) {
          assert.ok(depth >= 6 - step && depth <= 6)
          arrivals++
        } else if (before[j] > 0) assert.ok(depth < before[j] && before[j] - depth <= step)
      }
    }
    assert.ok(arrivals > ROCK_COUNT, `${arrivals} arrivals`)
    assert.equal(flying(s.rockDepths), 0)
  }
})

test('approach distance starts over at each arrival and stays fixed in reduced motion', () => {
  const { s, play } = passage()
  play(89, 0.04)
  const traveled = s.regionDistance
  assert.ok(traveled > 5)
  play(1.1, 0.04)
  assert.equal(s.region, 1)
  assert.ok(s.regionDistance < 0.1 && s.distance > traveled)
  const position = s.regionDistance
  play(6, 0.5, { busy: true, reduced: true })
  assert.equal(s.regionDistance, position)
  assert.ok(s.rockDepths.every(z => z === 0))
  play(5, 0.4, { six: loud })
  assert.ok(s.regionDistance > position && s.rockDepths.some(z => z > 0))
  play(0.1, 0.4, { reduced: true })
  assert.ok(s.rockDepths.every(z => z === 0))
})

// Every place's share of the view, in ROUTE order. Aurelia has no weight of its own: it is what
// the other four leave.
const shares = (s: Flight) => [1 - s.vesper - s.glacialis - s.abyss - s.shell, s.vesper, s.glacialis, s.abyss, s.shell]
// Only the place the ship is at and the next one may show, and together they fill the view.
function checkShares(s: Flight, label: string) {
  const all = shares(s), next = (s.region + 1) % ROUTE.length
  assert.equal(all.length, ROUTE.length)
  assert.ok(all.every(x => x >= -1e-9 && x <= 1 + 1e-9), `${label}: ${all}`)
  assert.ok(Math.abs(all[s.region] + all[next] - 1) < 1e-9, `${label}: ${all}`)
  return all
}

test('the five places always share the whole view, over a full lap by fade and by jump', () => {
  for (const hz of [30, 60]) {
    for (const jumps of [false, true]) {
      const { s, play, phases } = passage(hz)
      const label = `${jumps ? 'jumps' : 'fades'} at ${hz} Hz`
      const reached = [s.region]
      let last = checkShares(s, label)
      const seconds = jumps ? 30 + 5 * 36 : 5 * FLIGHT.passage + 1
      for (let i = 0; i < seconds * hz; i++) {
        const t = i / hz
        const six = jumps && t >= 30 && (t - 30) % 36 < 10 ? drop(t) : hush
        play(1 / hz, 0.05, { six })
        const all = checkShares(s, `${label}, ${t} s`)
        // A fade never snaps. A jump changes place out of sight, with the tunnel whole.
        const step = Math.max(...all.map((x, k) => Math.abs(x - last[k])))
        if (s.warp < 1) assert.ok(step <= 1.5 / (FLIGHT.dissolve * hz) + 1e-9, `${label}, ${t} s: ${step}`)
        if (s.region !== reached.at(-1)) reached.push(s.region)
        last = all
      }
      assert.deepEqual(reached, [0, 1, 2, 3, 4, 0], label)
      assert.equal(phases.filter(phase => phase === 'ignition').length, jumps ? 5 : 0, label)
    }
  }
})

test('the Shell fades in from The Abyss and out to Aurelia over six seconds', () => {
  for (const hz of [30, 60, 120]) {
    for (const [from, to] of [[3, 4], [4, 0]]) {
      const { s, play, phases } = passage(hz)
      const label = `${ROUTE[from]} to ${ROUTE[to]} at ${hz} Hz`
      s.region = from
      play(FLIGHT.passage - FLIGHT.dissolve - 0.1, 0.05)
      assert.equal(shares(s)[from], 1, `${label}: whole until the fade`)
      let last = 0, fading = 0
      for (let i = 0; i < (FLIGHT.dissolve + 0.2) * hz; i++) {
        play(1 / hz, 0.05)
        const share = checkShares(s, label)[to]
        assert.ok(share >= last - 1e-9, `${label}: never turns back`)
        if (share > 0 && share < 1) {
          fading++
          assert.equal(s.visibleRegion, share >= 0.5 ? to : from, label)
        }
        last = share
      }
      assert.ok(Math.abs(fading / hz - FLIGHT.dissolve) <= 3 / hz, `${label}: ${fading / hz} s`)
      assert.deepEqual([s.region, last], [to, 1], label)
      assert.deepEqual(phases, ['recovery'], `${label}: no jump`)
    }
  }
})

test('a drop at the hype jumps into the Shell and out of it', () => {
  for (const hz of [30, 60, 120]) {
    for (const [from, to] of [[3, 4], [4, 0]]) {
      const { s, play, phases } = passage(hz)
      const label = `${ROUTE[from]} to ${ROUTE[to]} at ${hz} Hz`
      s.region = from
      play(30, 0.05, { six: hush })
      for (let i = 0; i < 12 * hz; i++) {
        play(1 / hz, 0.05, { six: drop(i / hz) })
        const arrived = s.phase === 'exit' || s.phase === 'recovery'
        assert.equal(s.region, arrived ? to : from, `${label}: ${s.phase}`)
        assert.equal(shares(s)[s.region], 1, `${label}: the change is a cut inside the tunnel`)
      }
      assert.deepEqual(phases, ['ignition', 'tunnel', 'exit', 'recovery'], label)
    }
  }
})

test('with reduced motion the Shell still comes and goes by fade, and drops never jump', () => {
  const hz = 60
  const { s, play, phases } = passage(hz)
  s.region = 3
  play(1 / hz, 0.05, { reduced: true, six: hush })
  const reached: number[] = []
  let last = shares(s)
  for (let i = 0; i < (2 * FLIGHT.passage + 1) * hz; i++) {
    const t = i / hz, region = s.region
    play(1 / hz, 0.05, { reduced: true, six: t % 36 < 26 ? hush : drop(t) })
    const all = checkShares(s, `${t} s`)
    assert.ok(all.every((x, k) => Math.abs(x - last[k]) <= 1.5 / (FLIGHT.dissolve * hz) + 1e-9), `${t} s: no cut`)
    assert.deepEqual([s.warp, s.charge, s.dropFlash], [0, 0, 0])
    if (s.region !== region) reached.push(s.region)
    last = all
  }
  assert.deepEqual(reached, [4, 0])
  assert.deepEqual([...new Set(phases)].sort(), ['cruise', 'recovery'])
})

// The Shell's star: its light in quiet, and the most a loud section adds.
const STAR = 0.62, SWELL = 0.5
test('the star brightens and dims with the section over a second or two', () => {
  const after: number[][] = []
  for (const hz of [30, 60, 120]) {
    const { s, play } = passage(hz)
    assert.equal(s.starLight, STAR, 'starts at its quiet light')
    const marks: number[] = []
    const follow = (seconds: number, options: Parameters<typeof play>[2]) => {
      const lights = [s.starLight]
      for (let i = 0; i < seconds * hz; i++) {
        play(1 / hz, 0.3, options)
        lights.push(s.starLight)
        assert.ok(s.starLight >= STAR - 1e-9 && s.starLight <= STAR + SWELL + 1e-9)
        // The fastest a 1.6 s follow can move, so it can never flash.
        assert.ok(Math.abs(lights[i + 1] - lights[i]) <= SWELL / (1.6 * hz) + 1e-9, `${hz} Hz: ${i / hz} s`)
        if ((i + 1) % hz === 0) marks.push(s.starLight)
      }
      return lights
    }
    follow(10, { six: calm })
    const quiet = s.starLight
    assert.ok(quiet < STAR + 0.1, `${hz} Hz: calm music leaves it low (${quiet})`)
    const rise = follow(20, { six: loud })
    assert.ok(rise.every((x, i) => !i || x >= rise[i - 1] - 1e-9), `${hz} Hz: one steady rise`)
    assert.ok(s.starLight > STAR + SWELL * 0.95, `${hz} Hz: ${s.starLight}`)
    const fall = follow(40, { six: calm })
    // FIELD holds for a moment first, so the last trace of the rise (under a millionth) may finish.
    assert.ok(fall.every((x, i) => !i || x <= fall[i - 1] + 1e-6), `${hz} Hz: one steady fall`)
    assert.ok(s.starLight < STAR + 0.1, `${hz} Hz: ${s.starLight}`)
    after.push(marks)
  }
  for (const marks of after) marks.forEach((x, i) => assert.ok(Math.abs(x - after[1][i]) < 0.02, `second ${i}: the same at every frame rate`))

  const half = passage()
  half.play(25, 0.3, { six: loud, gain: 0.5 })
  assert.ok(Math.abs(half.s.starLight - STAR - SWELL / 2) < 0.03, `Reactivity scales it (${half.s.starLight})`)
  // A pause lets it sink back instead of cutting it.
  const paused = passage()
  paused.play(20, 0.3, { six: loud })
  const before = paused.s.starLight
  paused.play(1 / 60, 0.3, { six: loud, stale: true })
  assert.ok(before - paused.s.starLight < 0.006)
  paused.play(12, 0.3, { six: loud, stale: true })
  assert.ok(Math.abs(paused.s.starLight - STAR) < 0.001)
})

test('single beats never show in the star', () => {
  for (const hz of [30, 60, 120]) {
    const lights = [false, true].map(busy => {
      const { s, play } = passage(hz)
      const seen: number[] = []
      for (let i = 0; i < 12; i++) {
        play(1, 0.4, { six: loud, busy })
        seen.push(s.starLight)
      }
      return seen
    })
    assert.deepEqual(lights[1], lights[0], `${hz} Hz: detected hits change nothing`)

    // Hard kicks at 120 BPM in the levels themselves, once the section has settled.
    const { s, play } = passage(hz)
    const settled: { light: number; pulse: number }[] = []
    for (let i = 0; i < 30 * hz; i++) {
      const beat = (i / hz) % 0.5
      play(1 / hz, 0.3, { six: { bass: 0.1 + 0.6 * Math.exp(-beat / 0.09), mids: 0.3, highs: 0.2 } })
      if (i >= 28 * hz) settled.push({ light: s.starLight, pulse: s.bassPulse })
    }
    const swing = (key: 'light' | 'pulse') => Math.max(...settled.map(x => x[key])) - Math.min(...settled.map(x => x[key]))
    assert.ok(swing('pulse') > 0.2, `${hz} Hz: the kicks are there (${swing('pulse')})`)
    assert.ok(swing('light') < 0.02, `${hz} Hz: and the star holds still (${swing('light')})`)
  }
})

test('with reduced motion the star stays steady', () => {
  const still = passage()
  for (let i = 0; i < 20; i++) {
    still.play(1, 0.4, { six: i % 10 < 5 ? loud : calm, busy: true, reduced: true })
    assert.equal(still.s.starLight, STAR)
  }
  // Switched on in a loud section, it settles without a cut and then holds.
  const { s, play } = passage()
  play(20, 0.4, { six: loud })
  let last = s.starLight
  assert.ok(last > 1)
  for (let i = 0; i < 15 * 60; i++) {
    play(1 / 60, 0.4, { six: loud, busy: true, reduced: true })
    assert.ok(s.starLight <= last && last - s.starLight < 0.006)
    last = s.starLight
  }
  assert.ok(last - STAR < 0.001)
})

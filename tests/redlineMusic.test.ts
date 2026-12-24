import { createMusicPilot, updateMusicPilot } from '../src/scenes/crimson-horizon/musicPilot.ts'
import { sunHeight, sunScale } from '../src/scenes/redline/sun.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { createMusicAnalysis } from '../src/audio/music/analysis.ts'
import { createMusicFeatureStore, type MusicFeaturesV1 } from '../src/audio/musicFeatures.ts'
import { advance, createDrive, fullThrottle, targetSpeed, TOP_SPEED } from '../src/scenes/redline/drive.ts'
import { createLighting, duskAt, updateLighting } from '../src/scenes/redline/music.ts'

const quiet = createMusicFeatureStore().reader.read()
function frame(now: number, bass: number, mids: number, highs: number): MusicFeaturesV1 {
  const six = { subBass: 0, bass, lowMids: mids, highMids: mids, presence: highs, air: highs }
  return { ...quiet, session: 1, status: 'active', updatedAtSeconds: now, energy: { ...quiet.energy, six } }
}

test('Bass expands the sun and a separate midrange hit sends one road sweep', () => {
  for (const hz of [30, 60, 120]) {
    const music = createMusicAnalysis()
    const bins = new Float32Array(1024).fill(-Infinity)
    const light = createLighting()
    let sweeps = 0, peak = 0
    for (let i = 0; i < hz * 4; i++) {
      const now = i / hz
      bins[4] = now >= 1 && now < 1.13 ? -26 : -Infinity
      bins[40] = now >= 2 && now < 2.13 ? -26 : -Infinity
      music.update(bins, 48000, 2048, now * 1000, true)
      const previous = light.waveAge
      updateLighting(light, music.reader.read(), now, 1 / hz, 1, false)
      if (now < 2) {
        peak = Math.max(peak, light.sunPulse)
        assert.equal(light.waveStrength, 0)
      } else assert.ok(light.sunPulse < peak * .25)
      if (light.waveAge < previous) {
        sweeps++
        assert.ok(light.waveStrength > 0)
      }
      assert.equal(light.glint, 0)
      assert.equal(light.rays, 0)
    }
    assert.ok(peak > .1 && peak <= 1)
    assert.equal(sweeps, 1)
    assert.equal(light.waveStrength, 0)
  }
})

test('Mids warm the landscape, highs glint, a build and drop lift the rays across frame rates', () => {
  for (const hz of [30, 60, 120]) {
    const light = createLighting()
    let time = 0
    function play(seconds: number, bass: number, mids: number, highs: number) {
      for (let i = 0; i < seconds * hz; i++) {
        time += 1 / hz
        updateLighting(light, frame(time, bass, mids, highs), time, 1 / hz, 1, false)
      }
    }
    play(12, 0, 0.08, 0)
    assert.ok(light.warmth > 0.15)
    assert.equal(light.rays, 0)
    assert.equal(light.glint, 0)
    play(6, 0, 0.2, 0.13)
    assert.ok(light.rays > 0.5 && light.glint > 0.8)
    play(1, 0.46, 0.2, 0.13)
    assert.equal(light.structure.drops, 1)
    assert.ok(light.rays > 0.85 && light.rays <= 1)
    play(6, 0, 0, 0)
    assert.ok(light.glint < 0.001 && light.warmth < 0.001 && light.rays < 0.001)
  }
})

test('Kicks dip the car and fire the exhausts, alike at every frame rate', () => {
  const dips: number[] = []
  for (const hz of [30, 60, 120]) {
    const light = createLighting()
    updateLighting(light, frame(1 - 1 / hz, .1, 0, 0), 1 - 1 / hz, 1 / hz, 1, false)
    let sequence = 0, flames = 0, burning = false, low = 0, high = 0
    function play(from: number, seconds: number, spacing: number, strength: (n: number) => number) {
      let next = from, n = 0
      for (let i = Math.round(from * hz); i < Math.round((from + seconds) * hz); i++) {
        const now = i / hz, events = []
        if (now >= next - 1e-6) {
          events.push({ session: 1, sequence: ++sequence, band: 'low' as const, strength: strength(n++), timeSeconds: now, emittedAtSeconds: now })
          next += spacing
        }
        updateLighting(light, { ...frame(now, .1, 0, 0), sequence, events }, now, 1 / hz, 1, false)
        if (light.flame > .3 && !burning) flames++
        burning = light.flame > .3 || burning && light.flame > .1
        high = Math.max(high, light.dip)
        low = Math.min(low, light.dip)
      }
    }
    play(1, 4, .5, () => .5)
    assert.equal(flames, 8)
    assert.ok(high > .5 && high <= 1.1 && low < 0 && low > -.35, `${low} to ${high}`)
    dips.push(high)
    // The quieter notes between kicks leave the exhausts alone.
    flames = 0
    play(5, 4, .25, n => n % 2 ? .15 : .5)
    assert.equal(flames, 8)
    // Rolling bass can't make them flicker.
    flames = 0
    play(9, 3, .1, () => .5)
    assert.ok(flames <= 10, String(flames))
    play(12, 3, 10, () => 0)
    assert.deepEqual([light.dip, light.flame], [0, 0])
    // Reduced motion keeps the car still.
    const hit = { ...frame(16, .1, 0, 0), sequence: sequence + 1, events: [{ session: 1, sequence: sequence + 1, band: 'low' as const, strength: 1, timeSeconds: 16, emittedAtSeconds: 16 }] }
    updateLighting(light, hit, 16, 1 / hz, 1, true)
    assert.deepEqual([light.dip, light.dipSpeed, light.flame], [0, 0, 0])
  }
  assert.ok(Math.max(...dips) - Math.min(...dips) < .12, String(dips))
})

test('Dusk falls over a long song and lifts again in silence, for a new source and in reduced motion', () => {
  assert.deepEqual([0, 45, 240, 420, 540, 560].map(duskAt), [0, 0, 1, 1, 0, 0])
  assert.ok(sunHeight(1) < 0 && sunHeight(1) + .1 > .05, 'only the top of the sun stays above the horizon')
  for (const hz of [30, 60]) {
    const light = createLighting()
    let now = 1
    function play(seconds: number, level: number, session = 1) {
      let fastest = 0
      for (let i = 0; i < seconds * hz; i++) {
        now += 1 / hz
        const before = light.dusk
        updateLighting(light, { ...frame(now, level, level, 0), session }, now, 1 / hz, 1, false)
        fastest = Math.max(fastest, Math.abs(light.dusk - before) * hz)
      }
      return fastest
    }
    play(40, .2)
    assert.equal(light.dusk, 0)
    play(220, .2)
    assert.ok(light.dusk > .97)
    // A short break keeps the evening. A longer silence brings the sunset back gradually.
    play(1.5, 0)
    play(5, .2)
    assert.ok(light.dusk > .97)
    assert.ok(play(30, 0) < .21)
    assert.ok(light.dusk < .01)
    play(200, .2)
    assert.ok(light.dusk > .7)
    assert.ok(play(20, .2, 2) < .21)
    assert.ok(light.dusk < .05)
    play(200, .2, 2)
    updateLighting(light, frame(now, .2, .2, 0), now, 1 / hz, 1, true)
    assert.equal(light.dusk, 0)
  }
})

test('Source changes, stale input, zero reactivity and reduced motion cannot replay hits', () => {
  const light = createLighting()
  const song = frame(3, 0.2, 0.2, 0.2)
  const hit: MusicFeaturesV1 = {
    ...song, sequence: 2,
    events: [
      { session: 1, sequence: 1, band: 'mid', strength: 0.8, timeSeconds: 3, emittedAtSeconds: 3 },
      { session: 1, sequence: 2, band: 'low', strength: 0.8, timeSeconds: 3, emittedAtSeconds: 3 },
    ],
  }
  updateLighting(light, song, 3, 0.05, 1, false)
  updateLighting(light, hit, 3, 0.05, 1, false)
  assert.ok(light.sunPulse > 0 && light.waveStrength > 0 && light.glint > 0)
  for (let i = 0; i < 60; i++) updateLighting(light, hit, 4 + i / 20, 0.05, 1, false)
  assert.equal(light.waveStrength, 0)
  assert.ok(light.sunPulse < .002 && light.warmth < 0.001 && light.glint < 0.001)
  for (const [gain, reduced] of [[0, false], [1, true]] as const) {
    updateLighting(light, hit, 3, 0.05, gain, reduced)
    assert.deepEqual([light.warmth, light.glint, light.rays, light.waveStrength, light.sunPulse], [0, 0, 0, 0, 0])
    updateLighting(light, hit, 3, 0.05, 1, false)
    assert.equal(light.waveStrength, 0)
  }
  updateLighting(light, { ...hit, session: 2, sequence: 2 }, 3, 0.05, 1, false)
  assert.equal(light.waveStrength, 0)
  assert.equal(light.structure.since, 0.05)
})

test('Turbo and trails last through a normal drop and fade after 12 seconds without losing speed', () => {
  for (const hz of [30, 60, 120]) {
    const music = createMusicAnalysis()
    const bins = new Float32Array(1024).fill(-Infinity)
    const light = createLighting()
    const drive = createDrive()
    const ordinary = createDrive()
    for (let i = 0; i < 39 * hz; i++) {
      const now = i / hz
      const drop = now >= 10 && now < 30
      const gap = now >= 20 && now < 20.45
      // Keep the original steady bass entrance, then alternate kicks and rests.
      bins[20] = gap ? -Infinity : drop && now >= 11 ? -36 : -43
      bins[4] = drop && !gap ? -30 : -Infinity
      if (drop && now >= 11 && !gap) bins[4] = now % 0.5 < 0.17 ? -26 : -38
      music.update(bins, 48000, 2048, now * 1000, true)
      const features = music.reader.read()
      updateLighting(light, features, now, 1 / hz, 1, false)
      const target = targetSpeed(features, now, 1)
      advance(drive, 1 / hz, target, false, light.sustain)
      advance(ordinary, 1 / hz, target, false)
      assert.ok(drive.speed <= TOP_SPEED)
      if (now < 10) assert.equal(drive.turbo, 0)
      if (i === 10.5 * hz) {
        assert.ok(drive.speed < 100 / 3.6)
        const effect = fullThrottle(drive.speed, drive.sustain, drive.actionSeconds)
        assert.ok(effect.wing > 0.9 && effect.trails > 0.9)
      }
      if (i === 12 * hz) assert.ok(drive.speed > ordinary.speed + 6)
      if (now >= 11 && now < 30) assert.ok(drive.sustain > 0.99)
      if (now >= 11 && now <= 22) {
        assert.ok(drive.turbo > 0.99)
        assert.ok(fullThrottle(drive.speed, drive.sustain, drive.actionSeconds).trails > 0.99)
      }
      if (now === 23.5) assert.ok(drive.turbo > 0 && drive.turbo < 1)
      if (now >= 25 && now < 30) {
        assert.equal(drive.turbo, 0)
        const effect = fullThrottle(drive.speed, drive.sustain, drive.actionSeconds)
        assert.equal(effect.trails, 0)
        assert.equal(effect.wing, 1)
      }
      if (now >= 16 && now < 30) assert.ok(drive.speed > TOP_SPEED - 0.6)
      if (now === 33) assert.ok(drive.speed < TOP_SPEED - 2 && drive.sustain < 0.1)
    }
    assert.equal(light.structure.drops, 1)
    assert.equal(drive.turbo, 0)
    assert.ok(drive.speed < 70 / 3.6)
  }
})

test('High speed releases when the bass leaves even if the backing stays loud', () => {
  const light = createLighting()
  for (let i = 0; i < 30 * 60; i++) {
    const now = i / 60
    const bass = now >= 10 && now < 21 ? 0.5 : 0.01
    updateLighting(light, frame(now, bass, 0.35, 0.25), now, 1 / 60, 1, false)
    if (now === 20) assert.ok(light.sustain > 0.99)
  }
  assert.equal(light.structure.drops, 1)
  assert.equal(light.sustain, 0)
})

test('Stale playback cancels ignition and a source switch or reduced motion clears turbo', () => {
  const light = createLighting()
  for (let i = 0; i < 220; i++) {
    const now = i / 20
    updateLighting(light, frame(now, now >= 10 ? 0.5 : 0, 0.1, 0.05), now, 0.05, 1, false)
  }
  assert.ok(light.sustain > 0.95)
  const drive = createDrive()
  drive.speed = TOP_SPEED
  advance(drive, 0.05, TOP_SPEED, false, light.sustain)
  assert.equal(drive.speed, TOP_SPEED)
  assert.ok(drive.turbo > 0.95)
  advance(drive, 0.05, TOP_SPEED, true, light.sustain)
  assert.equal(drive.turbo, 0)
  assert.equal(drive.sustain, 0)
  const song = frame(11, 0.5, 0.1, 0.05)
  for (const [session, gain, reduced] of [[2, 1, false], [1, 0, false], [1, 1, true]] as const) {
    const copy = structuredClone(light)
    updateLighting(copy, { ...song, session }, 11, 0.05, gain, reduced)
    assert.equal(copy.sustain, 0)
  }
  updateLighting(light, song, 11.3, 0.05, 1, false)
  for (let i = 1; i <= 25; i++) {
    const now = 11.3 + i / 20
    updateLighting(light, frame(now, 0.5, 0.1, 0.05), now, 0.05, 1, false)
  }
  assert.equal(light.sustain, 0)
})

test('Narrow bands light distinct landmarks and release on silence across frame rates', () => {
  const cues = ['horizonGlow', 'sunPulse', 'terrainLight', 'markerLight', 'glint'] as const
  for (const hz of [30, 60, 120]) {
    for (const [index, bin] of [2, 4, 20, 60, 300].entries()) {
      const music = createMusicAnalysis()
      const bins = new Float32Array(1024).fill(-Infinity)
      const light = createLighting()
      const cue = cues[index]
      let peak = 0
      for (let i = 0; i < hz * 4; i++) {
        const now = i / hz
        bins[bin] = now >= 1 && now < 1.2 ? -26 : -Infinity
        music.update(bins, 48000, 2048, now * 1000, true)
        updateLighting(light, music.reader.read(), now, 1 / hz, 1, false)
        peak = Math.max(peak, light[cue])
        for (const other of cues) {
          // Sub-bass also belongs to the shared low onset channel.
          if (other !== cue && !(bin === 2 && other === 'sunPulse')) assert.equal(light[other], 0)
        }
      }
      assert.ok(peak > (cue === 'sunPulse' ? .4 : .55) && peak <= 1, cue + ' peak ' + peak + ' at ' + hz + ' Hz')
      assert.ok(light[cue] < (cue === 'sunPulse' ? .01 : .001))
      if (cue === 'terrainLight') assert.ok(light.terrainPhase > 0)
    }
  }
})

test('Combined music lights the scenery together and reduced motion clears it immediately', () => {
  const light = createLighting()
  const song = frame(1, .15, .12, .1)
  const mix = { ...song, energy: { ...song.energy, six: { ...song.energy.six, subBass: .2 } } }
  for (let i = 0; i < 12; i++) updateLighting(light, mix, 1 + i / 60, 1 / 60, .6, false)
  const values = () => [light.horizonGlow, light.terrainLight, light.markerLight, light.glint]
  assert.ok(values().every(x => x > .2 && x <= .6))
  updateLighting(light, mix, 1.2, 1 / 60, 1, true)
  assert.ok(values().every(x => x === 0))
  assert.equal(light.terrainPhase, 0)
})

test('Redline matches Crimson Horizon’s expansion curve on rapid kicks and held bass', () => {
  assert.equal(sunScale(1), 1.15)
  for (const hz of [30, 60, 120]) {
    const music = createMusicAnalysis()
    const light = createLighting()
    const crimson = createMusicPilot()
    const bins = new Float32Array(1024).fill(-Infinity)
    let peak = 0
    for (let i = 0; i < 4 * hz; i++) {
      const now = i / hz
      const kicks = now >= 1 && now < 2 && now % .2 < .09
      bins[4] = kicks || (now >= 2 && now < 3) ? -26 : -Infinity
      music.update(bins, 48000, 2048, now * 1000, true)
      updateMusicPilot(crimson, music.reader, 'candidate', 1 / hz, now, 1, false)
      updateLighting(light, music.reader.read(), now, 1 / hz, 1, false)
      const expected = 1 + .75 * (.15 * crimson.body + .05 * crimson.low)
      assert.ok(Math.abs(sunScale(light.sunPulse) - expected) < 1e-8)
      peak = Math.max(peak, light.sunPulse)
      if (now >= 3 && now < 3.25) assert.ok(light.sunPulse > .3)
      assert.equal(light.rays, 0)
    }
    assert.ok(peak > .5)
    updateLighting(light, music.reader.read(), 4, 1 / hz, 1, true)
    assert.equal(sunScale(light.sunPulse), 1)
    assert.equal(light.sunHits.length, 0)
  }
})

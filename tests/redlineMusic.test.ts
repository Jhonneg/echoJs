import test from 'node:test'
import assert from 'node:assert/strict'
import { createMusicAnalysis } from '../src/audio/music/analysis.ts'
import { createMusicFeatureStore, type MusicFeaturesV1 } from '../src/audio/musicFeatures.ts'
import { advance, createDrive, fullThrottle, targetSpeed, TOP_SPEED } from '../src/scenes/redline/drive.ts'
import { createLighting, updateLighting } from '../src/scenes/redline/music.ts'

const quiet = createMusicFeatureStore().reader.read()
function frame(now: number, bass: number, mids: number, highs: number): MusicFeaturesV1 {
  const six = { subBass: 0, bass, lowMids: mids, highMids: mids, presence: highs, air: highs }
  return { ...quiet, session: 1, status: 'active', updatedAtSeconds: now, energy: { ...quiet.energy, six } }
}

test('A single bass hit through shared analysis sends one reflection down the road', () => {
  for (const hz of [30, 60, 120]) {
    const music = createMusicAnalysis()
    const bins = new Float32Array(1024).fill(-Infinity)
    const light = createLighting()
    let sweeps = 0
    for (let i = 0; i < hz * 3; i++) {
      const now = i / hz
      bins[4] = now >= 1 && now < 1.13 ? -26 : -Infinity
      music.update(bins, 48000, 2048, now * 1000, true)
      const previous = light.waveAge
      updateLighting(light, music.reader.read(), now, 1 / hz, 1, false)
      if (light.waveAge < previous) {
        sweeps++
        assert.ok(light.waveStrength > 0)
      }
      assert.equal(light.glint, 0)
      assert.equal(light.rays, 0)
    }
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

test('Source changes, stale input, zero reactivity and reduced motion cannot replay hits', () => {
  const light = createLighting()
  const song = frame(3, 0.2, 0.2, 0.2)
  const hit: MusicFeaturesV1 = {
    ...song, sequence: 1,
    events: [{ session: 1, sequence: 1, band: 'low', strength: 0.8, timeSeconds: 3, emittedAtSeconds: 3 }],
  }
  updateLighting(light, song, 3, 0.05, 1, false)
  updateLighting(light, hit, 3, 0.05, 1, false)
  assert.ok(light.waveStrength > 0 && light.glint > 0)
  for (let i = 0; i < 60; i++) updateLighting(light, hit, 4 + i / 20, 0.05, 1, false)
  assert.equal(light.waveStrength, 0)
  assert.ok(light.warmth < 0.001 && light.glint < 0.001)
  for (const [gain, reduced] of [[0, false], [1, true]] as const) {
    updateLighting(light, hit, 3, 0.05, gain, reduced)
    assert.deepEqual([light.warmth, light.glint, light.rays, light.waveStrength], [0, 0, 0, 0])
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

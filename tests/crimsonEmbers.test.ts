import assert from 'node:assert/strict'
import test from 'node:test'
import { createMusicFeatureStore, type OnsetEvent } from '../src/audio/musicFeatures.ts'
import { emptySixBands } from '../src/audio/signal.ts'
import { NEAR_EVERY, createEmberSeeds, emberCount, emberLight, emberVertex } from '../src/scenes/crimson-horizon/embers.ts'
import { createMusicPilot, updateMusicPilot } from '../src/scenes/crimson-horizon/musicPilot.ts'

test('a fixed pool gives each quality an even split between the banks', () => {
  const seeds = createEmberSeeds()
  assert.deepEqual(seeds, createEmberSeeds())
  assert.equal(seeds.length, emberCount('standard') * 3)
  assert.equal(emberCount('low'), emberCount('standard') / 2)
  for (let i = 0; i < seeds.length; i += 3) {
    const x = seeds[i]
    assert.ok(Math.abs(x) >= .12 && Math.abs(x) <= 1)
    assert.equal(Math.sign(x), i % 6 === 0 ? 1 : -1)
    for (const seed of [seeds[i + 1], seeds[i + 2]]) assert.ok(seed >= 0 && seed < 1)
  }
})

test('quiet treble is visible and the strongest accent stays capped', () => {
  const music = createMusicPilot()
  music.weight = 1
  music.air = .1
  const quiet = emberLight(music, 1)
  assert.ok(quiet > .3 && quiet < .45)
  music.air = 1
  assert.equal(emberLight(music, 1), 1)
  assert.equal(emberLight(music, 0), 0)
})

test('treble lights the embers briefly and motion or playback overrides clear them without replay', () => {
  const music = createMusicPilot(), store = createMusicFeatureStore()
  let now = 10
  const events: OnsetEvent[] = []
  const step = (band?: OnsetEvent['band'], gain = 1, reduced = false, stale = false) => {
    now += .05
    if (band) events.push({ session: 1, sequence: events.length + 1, band, timeSeconds: now, emittedAtSeconds: now, strength: .8 })
    store.publish({ session: 1, sequence: events.length, events, updatedAtSeconds: now - (stale ? 1 : 0), status: 'active',
      sampleRate: 48000, fftSize: 2048, context: { activity: 1, brightness: 1, brightnessValid: true, intensity: 1 },
      energy: { overall: 1, low: 1, mid: 1, high: 1, six: { ...emptySixBands(), air: .7, presence: .3 } } })
    updateMusicPilot(music, store.reader, 'candidate', .05, now, gain, reduced)
    return emberLight(music, gain)
  }
  for (let i = 0; i < 12; i++) assert.equal(step('low'), 0)
  assert.equal(step('mid'), 0)
  step('high')
  const peak = step()
  assert.ok(peak > .8 && peak < 1)
  assert.ok(Math.abs(step(undefined, .5) - peak / 2) < 1e-10)
  for (let i = 0; i < 40; i++) assert.ok(step() < peak)
  assert.equal(step(), 0)
  for (const [gain, reduced, stale] of [[0, false, false], [1, true, false], [1, false, true]] as const) {
    step('high')
    assert.ok(step() > 0)
    assert.equal(step('high', gain, reduced, stale), 0)
    assert.equal(step(), 0)
  }
})

test('the few close embers are shared evenly between the banks on every quality', () => {
  const seeds = createEmberSeeds()
  assert.match(emberVertex, new RegExp(`gl_VertexID % ${NEAR_EVERY} < 2`))
  for (const quality of ['standard', 'low'] as const) {
    const near = Array.from({ length: emberCount(quality) }, (_, i) => i).filter(i => i % NEAR_EVERY < 2)
    assert.equal(near.length, emberCount(quality) / 8)
    assert.equal(near.filter(i => seeds[i * 3] < 0).length, near.length / 2)
  }
})

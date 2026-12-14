import assert from 'node:assert/strict'
import test from 'node:test'
import type { MusicFeaturesV1, OnsetEvent } from '../src/audio/musicFeatures.ts'
import { CONSTELLATION_BEATS, createConstellationBeats, updateConstellationBeats } from '../src/scenes/crimson-horizon/constellationBeats.ts'

const TOTAL = 16
// A minimal live feature view; each `hit` publishes one onset at the current time.
function harness() {
  let sequence = 0, now = 10
  const view = { version: 1, session: 1, frame: 0, updatedAtSeconds: now, status: 'active', sampleRate: 48000, fftSize: 2048,
    energy: { low: 0, mid: 0, high: 0, overall: 0, six: { subBass: 0, bass: 0, lowMids: 0, highMids: 0, presence: 0, air: 0 } },
    sequence: 0, events: [] as OnsetEvent[], context: { intensity: 0, brightness: 0, brightnessValid: false, activity: 0 } }
  const state = createConstellationBeats()
  const step = (seconds: number, options: { band?: OnsetEvent['band'], dropped?: boolean, reduced?: boolean, live?: boolean } = {}) => {
    now += seconds
    view.updatedAtSeconds = options.live === false ? now - 1 : now
    view.events = options.band ? [{ session: 1, sequence: ++sequence, band: options.band, timeSeconds: now, emittedAtSeconds: now, strength: 0.8 }] : []
    view.sequence = sequence
    updateConstellationBeats(state, view as unknown as MusicFeaturesV1, now, seconds, TOTAL, 1, options.reduced ?? false, options.dropped ?? false)
  }
  step(0) // the first frame of a session skips what was already published, as the music pilot does
  return { state, step }
}

test('each low hit draws one more line; close hits and other bands do not', () => {
  const { state, step } = harness()
  step(0.5, { band: 'low' })
  assert.equal(state.target, 1)
  step(0.1, { band: 'low' }) // within the debounce
  step(0.1, { band: 'high' })
  step(0.1, { band: 'mid' })
  assert.equal(state.target, 1)
  step(0.3, { band: 'low' })
  assert.equal(state.target, 2)
  // The line draws along its length over the draw time, then stays.
  for (let i = 0; i < 10; i++) step(0.05)
  assert.equal(state.drawn, 2)
  assert.ok(state.level > 0.99)
})

test('a complete sky holds for a bar of beats, then starts over', () => {
  const { state, step } = harness()
  for (let i = 0; i < TOTAL; i++) step(0.5, { band: 'low' })
  assert.equal(state.target, TOTAL)
  for (let i = 0; i < CONSTELLATION_BEATS.hold; i++) step(0.5, { band: 'low' })
  assert.equal(state.target, TOTAL)
  step(0.5, { band: 'low' })
  assert.equal(state.target, 1)
  assert.ok(state.leaving > 0.85, 'the old sky starts fading this frame')
})

test('a drop completes the sky at once', () => {
  const { state, step } = harness()
  step(0.5, { band: 'low' })
  step(0.02, { dropped: true })
  assert.equal(state.target, TOTAL)
  assert.ok(state.pulse > 0.85, 'the flash starts decaying this frame')
})

test('silence fades the lines out and resets them', () => {
  const { state, step } = harness()
  for (let i = 0; i < 5; i++) step(0.5, { band: 'low' })
  for (let i = 0; i < 40; i++) step(0.05)
  assert.ok(state.level > 0.99, 'still lit within the quiet allowance')
  for (let i = 0; i < 60; i++) step(0.05)
  assert.equal(state.level, 0)
  assert.equal(state.target, 0)
  assert.equal(state.drawn, 0)
})

test('reduced motion and stale input draw nothing', () => {
  for (const options of [{ reduced: true }, { live: false }]) {
    const { state, step } = harness()
    for (let i = 0; i < 4; i++) step(0.5, { band: 'low', ...options })
    step(0.02, { dropped: true, ...options })
    assert.equal(state.target, 0)
    assert.equal(state.level, 0)
  }
})

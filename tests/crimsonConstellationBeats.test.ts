import assert from 'node:assert/strict'
import test from 'node:test'
import type { MusicFeaturesV1, OnsetEvent } from '../src/audio/musicFeatures.ts'
import { CONSTELLATION_BEATS, createConstellationBeats, updateConstellationBeats } from '../src/scenes/crimson-horizon/constellationBeats.ts'

const TOTAL = 4
// A minimal live feature view; each `hit` publishes one onset at the current time.
function harness() {
  let sequence = 0, now = 10
  const view = { version: 1, session: 1, frame: 0, updatedAtSeconds: now, status: 'active', sampleRate: 48000, fftSize: 2048,
    energy: { low: 0, mid: 0, high: 0, overall: 0, six: { subBass: 0, bass: 0, lowMids: 0, highMids: 0, presence: 0, air: 0 } },
    sequence: 0, events: [] as OnsetEvent[], context: { intensity: 0, brightness: 0, brightnessValid: false, activity: 0 } }
  const state = createConstellationBeats()
  const step = (seconds: number, options: { band?: OnsetEvent['band'], dropped?: boolean, reduced?: boolean, live?: boolean, gain?: number } = {}) => {
    now += seconds
    view.updatedAtSeconds = options.live === false ? now - 1 : now
    view.events = options.band ? [{ session: 1, sequence: ++sequence, band: options.band, timeSeconds: now, emittedAtSeconds: now, strength: 0.8 }] : []
    view.sequence = sequence
    updateConstellationBeats(state, view as unknown as MusicFeaturesV1, now, seconds, options.gain ?? 1, options.reduced ?? false, options.dropped ?? false)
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

test('the current figure holds for four beats before the next begins', () => {
  const { state, step } = harness()
  for (let i = 0; i < TOTAL; i++) step(0.5, { band: 'low' })
  assert.equal(state.target, TOTAL)
  for (let i = 0; i < CONSTELLATION_BEATS.hold; i++) step(0.5, { band: 'low' })
  assert.equal(state.target, TOTAL)
  step(0.5, { band: 'low' })
  assert.equal(state.target, 1)
  assert.equal(state.figure, 1)
  assert.ok(state.leaving > 0.85, 'the previous figure starts scattering this frame')
  for (let i = 0; i < 24; i++) step(0.05)
  assert.equal(state.leaving, 0)
  assert.equal(state.drawn, 1)
})

test('a drop finishes only the current figure', () => {
  const { state, step } = harness()
  step(0.5, { band: 'low' })
  step(0.02, { dropped: true })
  assert.equal(state.target, TOTAL)
  assert.equal(state.figure, 0)
  assert.equal(state.leaving, 0)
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

test('four successive groups of eight low hits visit every figure and wrap', () => {
  const { state, step } = harness()
  for (const figure of [0, 1, 2, 3, 0]) {
    for (let i = 1; i <= 8; i++) {
      step(0.4, { band: 'low' })
      assert.equal(state.figure, figure)
      assert.equal(state.target, Math.min(i, 4))
    }
  }
})

test('reduced motion and zero gain clear a transition without replaying skipped hits', () => {
  for (const option of [{ reduced: true }, { gain: 0 }]) {
    const { state, step } = harness()
    for (let i = 0; i < 9; i++) step(.4, { band: 'low' })
    assert.ok(state.leaving > 0)
    step(.05, { ...option, band: 'low', dropped: true })
    assert.equal(state.leaving, 0)
    assert.equal(state.level, 0)
    step(.05)
    assert.equal(state.target, 0)
    assert.equal(state.drawn, 0)
  }
})

test('bass notes between the kicks brighten the figure without speeding it up', () => {
  const { state, step } = harness()
  const beat = 60 / 124
  for (let i = 1; i <= 8; i++) {
    step(beat / 2, { band: 'low' }) // the kick
    assert.equal(state.figure, 0)
    assert.equal(state.target, Math.min(i, TOTAL))
    step(beat / 2, { band: 'low' }) // the offbeat bass note
    assert.equal(state.target, Math.min(i, TOTAL), 'no extra line')
    assert.ok(state.pulse > 0.75, 'still brightens')
  }
  step(beat / 2, { band: 'low' })
  assert.equal(state.figure, 1, 'the ninth kick starts the next figure')
})

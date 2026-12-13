import test from 'node:test'
import assert from 'node:assert/strict'
import { createMusicFeatureStore } from '../src/audio/musicFeatures.ts'
import { emptySixBands } from '../src/audio/signal.ts'
import { createNocturneVisualState, updateNocturneVisualState } from '../src/scenes/nocturne/visualState.ts'

// The real Nocturne visual state, with bass onset events published like the analysis does.
function scene({ mode = 'audio', reactivity = 1, reduced = false }: { mode?: 'audio' | 'manual', reactivity?: number, reduced?: boolean } = {}) {
  const store = createMusicFeatureStore(), state = createNocturneVisualState(), reader = store.reader
  const input:any={ session: 1, status: 'active', sampleRate: 48000, fftSize: 2048, events: [], sequence: 0, updatedAtSeconds: 1,
    energy: { low: 0.3, mid: 0, high: 0, overall: 0.3, six: { ...emptySixBands(), bass: 0.3, subBass: 0.3 } },
    context: { intensity: 0.6, brightness: 0, brightnessValid: false, activity: 0 } }
  let time = 1, sequence = 0
  const step = (seconds = 1 / 60) => {
    for (let i = 0; i < Math.round(seconds * 60); i++) {
      time += 1 / 60; input.updatedAtSeconds = time; store.publish(input); input.events = []
      updateNocturneVisualState(state, reader, mode, { magenta: 1, cyan: 1, cyanPanel: 1, violet: 1 }, reactivity, reduced, 1 / 60, time)
    }
  }
  const hit = (strength = 0.35, band = 'low') => {
    sequence++; input.sequence = sequence
    input.events = [{ session: 1, sequence, band, strength, timeSeconds: time, emittedAtSeconds: time }]
    step()
  }
  return { state, step, hit }
}

test('Railway signals consume each accepted bass attack once, in time with magenta', () => {
  for (const strength of [.17, .35]) {
    const s = scene()
    s.step(1)
    assert.equal(s.state.bassHit, 0)
    s.hit(strength)
    assert.ok(s.state.magenta.mainAccent > 0)
    assert.ok(s.state.bassHit > 0)
    s.step()
    assert.equal(s.state.bassHit, 0)
  }
})

test('Weak hits, other bands and suppressed attacks leave the signals still', () => {
  for (const options of [{ mode: 'manual' }, { reactivity: 0 }, { reduced: true }] as const) {
    const s = scene(options)
    s.step(1)
    s.hit()
    assert.equal(s.state.bassHit, 0)
  }
  const s = scene()
  for (const band of ['low', 'mid', 'high']) {
    s.step(1)
    s.hit(band === 'low' ? .05 : .35, band)
    assert.equal(s.state.bassHit, 0)
  }
})

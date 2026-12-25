import assert from 'node:assert/strict'
import test from 'node:test'
import { createMusicAnalysis } from '../src/audio/music/analysis.ts'
import { createStructure } from '../src/audio/music/structure.ts'
import { createMusicFeatureStore, type MusicFeaturesV1 } from '../src/audio/musicFeatures.ts'
import { advanceBroadcast, createBroadcast, channels, tuningProgress } from '../src/scenes/transmission/broadcast.ts'

const idle = createMusicFeatureStore().reader.read()
const quiet: MusicFeaturesV1 = { ...idle, status: 'active', updatedAtSeconds: 10, session: 1 }
const tone = { ...quiet, energy: { ...quiet.energy, low: .1 } }

test('only fresh audible energy tunes in, with a short hold across rests', () => {
  const b = createBroadcast()
  assert.equal(advanceBroadcast(b, quiet, 10, .1), null)
  assert.equal(advanceBroadcast(b, tone, 10, .1), 'test')
  assert.equal(advanceBroadcast(b, quiet, 10, .2), 'test')
  assert.equal(advanceBroadcast(b, quiet, 10, .2), 'test')
  assert.equal(advanceBroadcast(b, quiet, 10, .2), null)
  for (const off of [idle, { ...tone, updatedAtSeconds: 9.7 }, { ...tone, energy: { ...tone.energy, low: NaN } }]) {
    advanceBroadcast(b, tone, 10, .1)
    assert.equal(advanceBroadcast(b, off, 10, .1), null)
    assert.equal(b.low, 0)
  }
})

test('the 2D program follows the three bands independently and clears levels on session changes', () => {
  const b = createBroadcast()
  for (const [i, key] of (['low','mid','high'] as const).entries()) {
    advanceBroadcast(b, { ...quiet, session: i + 1, energy: { ...quiet.energy, [key]: .1 } }, 10, .1)
    assert.ok(b[key] > 0 && b[key] <= 1)
    assert.equal([b.low,b.mid,b.high].filter(Boolean).length, 1)
    assert.ok(Math.abs(b.time - .1*(i+1)) < .00001)
  }
})

function play(b: ReturnType<typeof createBroadcast>, seconds: number, input = tone, hz = 60) {
  for (let i = 0; i < Math.round(seconds * hz); i++) advanceBroadcast(b, input, 10, 1/hz)
  return channels[b.channel]
}

const mids = { ...tone, energy: { ...tone.energy, low: 0, mid: .1 } }
const build = { ...tone, song: { ...createStructure(), build: .7 } }
const drop = { ...build, song: { ...build.song, lastDrop: 9.95, drops: 1 } }
const accent: MusicFeaturesV1 = { ...tone, sequence: 1, events: [
  { session: 1, sequence: 1, band: 'low', timeSeconds: 9.91, emittedAtSeconds: 9.98, strength: .1 },
] }

test('steady music still visits every channel, with no mid-picture clock wrap', () => {
  assert.deepEqual(channels, ['test', 'liquid', 'commercial', 'vector', 'afterHours'])
  for (const hz of [30,60,120]) {
    const b = createBroadcast()
    assert.equal(play(b, 12, tone, hz), 'test')
    assert.equal(play(b, 1.2, tone, hz), 'liquid')
    assert.equal(play(b, 13.2, tone, hz), 'commercial')
    assert.equal(play(b, 13.2, tone, hz), 'vector')
    assert.equal(play(b, 13.2, tone, hz), 'afterHours')
    assert.equal(play(b, 13.2, tone, hz), 'test')
    assert.ok(b.time > 65)
  }
})

test('a sustained change of balance cuts early, independent of frame rate and volume', () => {
  for (const hz of [30,60,120]) {
    const b = createBroadcast()
    play(b, 4.1, tone, hz)
    assert.equal(play(b, 1, { ...tone, energy: { ...tone.energy, low: .8 } }, hz), 'test')
    play(b, .1, mids, hz)
    assert.equal(play(b, .8, tone, hz), 'test')
    assert.equal(play(b, .2, mids, hz), 'test')
    assert.equal(play(b, .35, mids, hz), 'liquid')
    assert.equal(play(b, 6, mids, hz), 'liquid')
  }
})

test('a phrase rest changes the picture on the return, never during the gap', () => {
  const b = createBroadcast()
  play(b, 5)
  play(b, .2, quiet)
  assert.equal(play(b, 1), 'test')
  play(b, .4, quiet)
  assert.equal(b.channel, 0)
  assert.equal(advanceBroadcast(b, tone, 10, .01), 'liquid')
  play(b, 5)
  play(b, 2, quiet)
  assert.equal(b.hold, 0)
  assert.equal(b.channel, 1)
  assert.equal(advanceBroadcast(b, tone, 10, .01), 'commercial')
})

test('builds defer routine cuts, then a fresh drop cuts once even before the normal minimum', () => {
  const b = createBroadcast()
  play(b, 8.2, build)
  assert.equal(play(b, 5, { ...accent, song: build.song }), 'test')
  assert.equal(play(b, .1, { ...drop, sequence: 1 }), 'liquid')
  assert.equal(play(b, 3, { ...drop, sequence: 1 }), 'liquid')
  const next = { ...drop, sequence: 1, song: { ...drop.song, lastDrop: 10 } }
  assert.equal(play(b, .1, next), 'commercial')
  assert.equal(play(b, 4, next), 'commercial')
})

test('a drop is consumed during the opening hold, on joining or when too old', () => {
  const b = createBroadcast()
  play(b, 1)
  assert.equal(play(b, 5, drop), 'test')
  assert.equal(play(b, 1, { ...drop, session: 2 }), 'test')
  assert.equal(play(b, 1, { ...drop, session: 3, song: createStructure() }), 'test')
  assert.equal(play(b, 1, { ...drop, session: 3, song: { ...drop.song, lastDrop: 9 } }), 'test')
})

test('after eight seconds only a fresh, substantial low or mid accent can cut', () => {
  const b = createBroadcast()
  play(b, 8.2)
  let sequence = 0
  for (const patch of [{ session: 9 }, { timeSeconds: 9 }, { strength: .001 }, { band: 'high' as const }]) {
    sequence++
    const hit = { ...accent.events[0], ...patch, sequence }
    assert.equal(play(b, .1, { ...tone, sequence, events: [hit] }), 'test')
  }
  sequence++
  const hit = { ...accent.events[0], band: 'mid' as const, sequence }
  const input = { ...tone, sequence, events: [hit] }
  assert.equal(play(b, .1, input), 'liquid')
  assert.equal(play(b, 9, input), 'liquid')
})

test('a detector restart keeps the channel but ignores history, while stopping rewinds', () => {
  const b = createBroadcast()
  play(b, 9)
  play(b, 9, accent)
  const time = b.time
  assert.equal(advanceBroadcast(b, { ...tone, session: 2, status: 'priming' }, 10, .1), null)
  assert.equal(b.time, time)
  const joined = { ...accent, session: 2, events: [{ ...accent.events[0], session: 2 }] }
  assert.equal(advanceBroadcast(b, joined, 10, .1), 'liquid')
  assert.equal(advanceBroadcast(b, idle, 10, .1), null)
  assert.equal(advanceBroadcast(b, tone, 10, .1), 'test')
})

test('the shared detector cuts on the first frame of a drop after a generated build', () => {
  const analysis = createMusicAnalysis()
  const bins = new Float32Array(1024).fill(-Infinity)
  const b = createBroadcast()
  let previous = 0
  let cuts = 0
  for (let i = 0; i < 19*60; i++) {
    const t = i / 60
    // Change bass to mids at 5 s, add a high riser, then bring back strong bass.
    bins[4] = t < 5 ? -30 : t < 15 ? -Infinity : -19
    bins[43] = t < 5 ? -56 : -30
    bins[340] = t >= 10 && t < 15 ? -40 + (t-10)*4 : -Infinity
    analysis.update(bins, 48000, 2048, t*1000, true)
    const features = analysis.reader.read()
    advanceBroadcast(b, features, t, 1/60)
    if (t === 6) assert.equal(b.channel, 1)
    if (t === 15) assert.ok(features.song!.build > .4)
    if (features.song!.lastDrop === t) {
      assert.ok(t >= 15 && t < 15.5)
      assert.equal(b.channel, (previous + 1) % channels.length)
      cuts++
    }
    previous = b.channel
  }
  assert.equal(cuts, 1)
})

test('channel cuts start a single timed retune, with a longer collapse on drops', () => {
  for (const hz of [30,60,120]) {
    const b = createBroadcast()
    play(b, 5, tone, hz)
    assert.equal(tuningProgress(b, 10), 1)
    play(b, .4, quiet, hz)
    assert.equal(advanceBroadcast(b, tone, 10, 1/hz), 'liquid')
    assert.equal(b.dropCut, false)
    assert.equal(tuningProgress(b, 10), 0)
    assert.ok(Math.abs(tuningProgress(b, 10.12) - .5) < 1e-6)
    assert.equal(tuningProgress(b, 10.25), 1)

    play(b, 3, tone, hz)
    assert.equal(advanceBroadcast(b, drop, 10, 1/hz), 'commercial')
    assert.equal(b.dropCut, true)
    assert.equal(tuningProgress(b, 10), 0)
    advanceBroadcast(b, drop, 10.18, 1/hz)
    assert.ok(Math.abs(tuningProgress(b, 10.18) - .5) < 1e-6)
    assert.equal(tuningProgress(b, 10.37), 1)
    assert.equal(tuningProgress(b, 40), 1)
  }
})

test('stopping or losing the signal cancels a transition without replaying it', () => {
  for (const off of [idle, { ...tone, status: 'priming' as const }, { ...tone, updatedAtSeconds: 9 }]) {
    const b = createBroadcast()
    play(b, 4)
    advanceBroadcast(b, drop, 10, .01)
    assert.equal(tuningProgress(b, 10), 0)
    assert.equal(advanceBroadcast(b, off, 10.01, .01), null)
    assert.equal(tuningProgress(b, 10.01), 1)
    advanceBroadcast(b, drop, 10.02, .01)
    assert.equal(tuningProgress(b, 10.02), 1)
  }
})

test('a drop confirmed during a cut adds the collapse without skipping the new channel', () => {
  for (const delay of [.185, .3]) {
    const b = createBroadcast()
    play(b, 5)
    play(b, .4, quiet)
    advanceBroadcast(b, tone, 10, .01)
    const now = 10 + delay
    const hit = { ...drop, updatedAtSeconds: now, song: { ...drop.song, lastDrop: now } }
    assert.equal(advanceBroadcast(b, hit, now, .01), 'liquid')
    assert.equal(b.dropCut, delay === .185)
    assert.equal(tuningProgress(b, now), delay === .185 ? 0 : 1)
    advanceBroadcast(b, hit, now + .05, .05)
    assert.ok(tuningProgress(b, now + .05) > 0)
    assert.equal(tuningProgress(b, now + .37), 1)
  }
})

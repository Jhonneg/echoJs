import assert from 'node:assert/strict'
import test from 'node:test'
import { createMusicFeatureStore, type MusicFeaturesV1 } from '../src/audio/musicFeatures.ts'
import { advanceBroadcast, createBroadcast, channels, channelSeconds } from '../src/scenes/transmission/broadcast.ts'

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

test('the station cycles in order across render rates', () => {
  assert.deepEqual(channels, ['test', 'liquid', 'commercial', 'vector'])
  assert.equal(channelSeconds, 8)
  for (const hz of [30,60,120]) {
    const b = createBroadcast()
    for (const channel of [...channels,channels[0]]) {
      for (let i = 0; i < channelSeconds * hz; i++) {
        const current = advanceBroadcast(b, tone, 10, 1/hz)
        if (i === hz) assert.equal(current, channel)
      }
    }
  }
})

test('a detector restart during playback does not restart the program, but stopping does', () => {
  const b = createBroadcast()
  for (let i = 0; i < 90; i++) advanceBroadcast(b, tone, 10, .1)
  const time = b.time
  advanceBroadcast(b, { ...tone, session: 2, status: 'priming' }, 10, .1)
  assert.equal(b.time, time)
  assert.equal(advanceBroadcast(b, { ...tone, session: 2 }, 10, .1), 'liquid')
  assert.equal(advanceBroadcast(b, idle, 10, .1), null)
  assert.equal(advanceBroadcast(b, tone, 10, .1), 'test')
})

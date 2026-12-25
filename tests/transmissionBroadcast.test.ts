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

test('the 2D program follows the three bands independently and resets on input changes', () => {
  const b = createBroadcast()
  for (const [i, key] of (['low','mid','high'] as const).entries()) {
    advanceBroadcast(b, { ...quiet, session: i + 1, energy: { ...quiet.energy, [key]: .1 } }, 10, .1)
    assert.ok(b[key] > 0 && b[key] <= 1)
    assert.equal([b.low,b.mid,b.high].filter(Boolean).length, 1)
    assert.equal(b.time, .1)
  }
})

test('the station cycles in order across render rates', () => {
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

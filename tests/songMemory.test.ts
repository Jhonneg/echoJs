import test from 'node:test'
import assert from 'node:assert/strict'
import { createMusicAnalysis } from '../src/audio/music/analysis.ts'
import type { MusicFeatureReader } from '../src/audio/musicFeatures.ts'
import type { Structure } from '../src/audio/music/structure.ts'
import { createBloomMusic, updateBloomMusic } from '../src/scenes/bloom/music.ts'
import * as crimson from '../src/scenes/crimson-horizon/songShape.ts'
import * as nocturne from '../src/scenes/nocturne/songShape.ts'
import { createLavenderResponse, updateLavenderResponse } from '../src/scenes/lavender-peaks/response.ts'
import { createFlight, updateFlight } from '../src/scenes/starsector/flight.ts'
import { createLighting, updateLighting } from '../src/scenes/redline/music.ts'
import { createSignal, updateSignal } from '../src/scenes/dead-air/signal.ts'
import { createStreaks, updateStreaks } from '../src/scenes/delirium/streaks.ts'

type Landscape = { song: Structure; update(reader: MusicFeatureReader, now: number, dt: number, gain?: number): void }
const landscapes: Record<string, () => Landscape> = {
  bloom() {
    const s = createBloomMusic()
    return { song: s.structure, update: (r, now, dt, gain = 1) => updateBloomMusic(s, r.read(), now, dt, gain, false, true) }
  },
  crimson() {
    const s = crimson.createSongShape()
    return { song: s.structure, update: (r, now, dt, gain = 1) => { crimson.updateSongShape(s, r.read(), dt, now, gain, false, true) } }
  },
  nocturne() {
    const s = nocturne.createSongShape()
    return { song: s.structure, update: (r, now, dt, gain = 1) => { nocturne.updateSongShape(s, r.read(), dt, now, gain, false, false) } }
  },
  lavender() {
    const s = createLavenderResponse()
    return { song: s.light.song, update: (r, now, dt, gain = 1) => { updateLavenderResponse(s, r, dt, now, gain, false) } }
  },
  starsector() {
    const s = createFlight()
    return { song: s.structure, update: (r, now, dt, gain = 1) => updateFlight(s, r.read(), now, dt, gain, false, { x: 0, y: 0 }) }
  },
  redline() {
    const s = createLighting()
    return { song: s.structure, update: (r, now, dt, gain = 1) => updateLighting(s, r.read(), now, dt, gain, false) }
  },
  'dead-air'() {
    const s = createSignal()
    return { song: s.song, update: (r, now, dt, gain = 1) => updateSignal(s, r.read(), now, dt, gain, false) }
  },
  delirium() {
    const s = createStreaks()
    return { song: s.structure, update: (r, now, dt, gain = 1) => { updateStreaks(s, r.read(), now, dt, r.read().status === 'active', gain) } }
  },
}

const hz = 60, rate = 48000, fft = 2048
// A quiet opening, a loud section from 14 s, a breakdown from 26 s and a second drop at 34 s.
const loud = (t: number) => (t > 14 && t < 26) || t > 34
function spectrum(bins: Float32Array, t: number) {
  bins.fill(-Infinity)
  const set = (hz: number, db: number) => { bins[Math.round((hz * fft) / rate)] = db }
  set(100, loud(t) ? -12 - 5 * ((t * 2) % 1) : -34)
  set(1000, loud(t) ? -24 : -34)
  set(8000, loud(t) ? -30 : -44)
}
function player() {
  const music = createMusicAnalysis(), bins = new Float32Array(fft / 2)
  let frame = 0
  return {
    music, get now() { return frame / hz },
    play(until: number, each: (now: number) => void, active = true) {
      while (frame / hz < until) {
        const now = ++frame / hz
        spectrum(bins, now)
        music.update(bins, rate, fft, now * 1000, active)
        each(now)
      }
    },
  }
}

for (const [name, create] of Object.entries(landscapes)) {
  test(`${name} opened during a song knows it as well as if it had been open all along`, () => {
    const { music, play } = player(), whole = create(), drops: number[] = []
    let last = 0
    const always = (now: number) => {
      whole.update(music.reader, now, 1 / hz)
      if (whole.song.drops > last) drops.push(now)
      last = whole.song.drops
    }
    play(20, always)
    const opened = create()
    let first = true
    // Opened 6 s after a drop, in the loud section.
    play(33, now => {
      always(now)
      opened.update(music.reader, now, 1 / hz)
      if (first) assert.ok(opened.song.since > 18 && opened.song.section > 0.5, `${name}: section ${opened.song.section}`)
      first = false
      assert.ok(Math.abs(opened.song.section - whole.song.section) < 0.02)
      assert.ok(Math.abs(opened.song.build - whole.song.build) < 0.02)
    })
    assert.equal(drops.length, 1, 'the first drop')
    assert.equal(opened.song.drops, 0, 'which is not replayed')
    // One opened 1 s before the second drop still catches it, on the same frame.
    const late = create(), caught: number[] = []
    let seen = 0
    play(40, now => {
      always(now)
      opened.update(music.reader, now, 1 / hz)
      late.update(music.reader, now, 1 / hz)
      if (late.song.drops > seen) caught.push(now)
      seen = late.song.drops
    })
    assert.equal(drops.length, 2)
    assert.deepEqual(caught, [drops[1]])
    assert.equal(opened.song.drops, 1)
  })
}

test('a new session, a pause and a seek still start the song again', () => {
  const { music, play } = player()
  const song = () => music.reader.read().song!
  play(20, () => {})
  assert.ok(song().since > 18)
  play(20.2, () => {}, false)
  assert.equal(song().since, 0, 'paused')
  play(30, () => {})
  assert.ok(song().since > 9)
  music.reset()
  assert.equal(song().since, 0, 'a new source')
})

test('Reactivity at 0 forgets nothing the shared reading knows', () => {
  const { music, play } = player(), redline = landscapes.redline()
  play(16, now => redline.update(music.reader, now, 1 / hz))
  play(20, now => redline.update(music.reader, now, 1 / hz, 0))
  play(20.1, now => redline.update(music.reader, now, 1 / hz))
  assert.ok(redline.song.since > 18)
})

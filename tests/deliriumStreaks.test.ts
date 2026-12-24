import assert from 'node:assert/strict'
import test from 'node:test'
import { createMusicFeatureStore, type MusicFeaturesV1, type OnsetBand } from '../src/audio/musicFeatures.ts'
import { createBayLights, updateBayLights } from '../src/scenes/delirium/lighting.ts'
import { MAX_STREAKS } from '../src/scenes/delirium/streaks.ts'

const base = createMusicFeatureStore().reader.read()
function frame(time: number, sequence = 0, band: OnsetBand = 'high'): MusicFeaturesV1 {
  return {
    ...base, session: 1, status: 'active', updatedAtSeconds: time, sequence,
    events: sequence ? [{ session: 1, sequence, band, timeSeconds: time, emittedAtSeconds: time, strength: .8 }] : [],
  }
}

test('only fresh treble hits launch a trail and repeat frames carry it down without retriggering', () => {
  const lights = createBayLights()
  const { sky } = lights
  const step = (f: MusicFeaturesV1, now = f.updatedAtSeconds) => updateBayLights(lights, f, now, .05, 1, false)
  step(frame(1, 1)) // entering mid-track
  step(frame(1.1, 2, 'low'))
  step(frame(1.2, 3, 'mid'))
  step({ ...frame(1, 4), updatedAtSeconds: 1.4 })
  step({ ...frame(1.5, 5), events: [{ ...frame(1.5, 5).events[0], session: 2 }] })
  assert.equal(sky.seed, 0)
  const hit = frame(1.6, 6)
  step(hit)
  const [x, height, length, light] = sky.points
  assert.ok(Math.abs(x) < 1 && height > .65 && length > 0 && light > 0)
  step(hit, 1.7)
  assert.equal(sky.points[0], x)
  assert.ok(sky.points[1] < height)
  assert.equal(sky.seed, 1)
  for (let i = 0; i < 24; i++) step(frame(2 + .05 * i, 6))
  assert.ok(sky.points.every(n => n === 0))
})

test('disabled motion, muted response and source changes discard pending hits', () => {
  for (const mode of ['reduced', 'muted', 'session', 'stale']) {
    const lights = createBayLights()
    updateBayLights(lights, frame(0), 0, .05, 1, false)
    updateBayLights(lights, frame(.1, 1), .1, .05, 1, false)
    assert.ok(lights.sky.points[3] > 0)
    const next = { ...frame(.2, 2), session: mode === 'session' ? 2 : 1 }
    updateBayLights(lights, next, mode === 'stale' ? .6 : .2, .05, mode === 'muted' ? 0 : 1, mode === 'reduced')
    if (mode !== 'stale') assert.ok(lights.sky.points.every(n => n === 0))
    updateBayLights(lights, { ...next, updatedAtSeconds: .7 }, .7, .05, 1, false)
    assert.ok(lights.sky.points.every(n => n === 0))
  }
})

test('a rising passage brightens and accelerates the rain, a bass jump launches one finite shower', () => {
  for (const fps of [30, 60, 120]) {
    const lights = createBayLights()
    const { sky } = lights
    const counts = [0, 0, 0, 0]
    const peaks = [0, 0, 0, 0]
    let shower = 0
    for (let i = 0; i < fps * 18; i++) {
      const t = i / fps
      const level = t < 4 ? .04 : t < 12 ? .04 + .035 * (t - 4) : 0
      const six = { ...base.energy.six, bass: t >= 12 && t < 15 ? .5 : 0, lowMids: level, air: level }
      const before = sky.seed
      updateBayLights(lights, { ...frame(t), energy: { ...base.energy, six } }, t, 1 / fps, 1, false)
      const active = sky.points.filter((n, j) => j % 4 === 3 && n > 0)
      if (t < 12) {
        const part = Math.floor(t / 3)
        counts[part] += sky.seed - before
        peaks[part] = Math.max(peaks[part], ...active)
      } else if (t < 14) shower = Math.max(shower, active.length)
      assert.equal(sky.points.length, MAX_STREAKS * 4)
      assert.ok(active.every(light => light <= 1))
    }
    assert.equal(counts[0], 0)
    assert.ok(counts[3] > counts[2] && peaks[3] > peaks[2])
    assert.equal(sky.structure.drops, 1)
    assert.ok(shower >= 10)
    assert.ok(sky.points.every(n => n === 0))
  }
})

test('pausing during a shower cancels delayed launches and lets the visible trails finish', () => {
  const lights = createBayLights()
  const { sky } = lights
  for (let i = 0; i < 240 && !sky.structure.drops; i++) {
    const t = i * .05
    const six = { ...base.energy.six, lowMids: .16, bass: t >= 10 ? .7 : 0 }
    updateBayLights(lights, { ...frame(t), energy: { ...base.energy, six } }, t, .05, 1, false)
  }
  assert.equal(sky.structure.drops, 1)
  const x = sky.points[0]
  assert.ok(sky.points[3] > 0 && sky.trails.some(t => t.age < 0))
  for (let i = 0; i < 24; i++) {
    updateBayLights(lights, base, 12 + .05 * i, .05, 1, false)
    if (i < 6) assert.equal(sky.points[0], x)
    assert.equal(sky.points[7], 0)
  }
  assert.ok(sky.points.every(n => n === 0))
})

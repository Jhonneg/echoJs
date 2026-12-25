import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CAMERA_Z, MONOLITH } from '../src/scenes/bloom/composition.ts'
import { RISING, STRANDS, createRisingWater, updateRisingWater } from '../src/scenes/bloom/risingWater.ts'

const never = { age: Infinity, strength: 0 }
const calm = { hyped: false, hype: 0, storm: 0, ring: never, burst: never }, hype = { ...calm, hyped: true, hype: 1 }
type Water = ReturnType<typeof createRisingWater>
const run = (w: Water, music: typeof calm, seconds: number, fps = 60) => { for (let i = 0; i < seconds * fps; i++) updateRisingWater(w, music, 1 / fps, false); return w }
const tops = (w: Water) => Array.from({ length: w.active }, (_, i) => w.place[i * 4 + 3] / w.look[i * 4 + 3])

test('Bloom water: nothing rises outside the hype, even on bass hits', () => {
  const w = createRisingWater('standard')
  for (let i = 0; i < 600; i++) updateRisingWater(w, { ...calm, ring: { age: (i % 30) / 60, strength: 0.8 } }, 1 / 60, false)
  assert.equal(w.active, 0); assert.equal(w.rain, 0)
})

test('Bloom water: a drop throws it up at once and the hype keeps the view full', () => {
  for (const fps of [30, 60, 120]) {
    const w = createRisingWater('standard')
    for (let i = 1; i <= 1.5 * fps; i++) updateRisingWater(w, { ...hype, storm: Math.exp(-i / fps / 2.6), burst: { age: i / fps, strength: 0.9 } }, 1 / fps, false)
    assert.ok(w.active > 150, `${w.active} strands 1.5 s after a drop at ${fps} Hz`)
    run(w, hype, 8, fps)
    assert.ok(w.active > 100 && w.active < STRANDS.standard, `${w.active} strands in the hype at ${fps} Hz`)
    assert.ok(tops(w).some(t => t > 0.5), 'they pass the top of the view')
    assert.ok(w.rain > 0.05, 'the lake is dimpled')
  }
})

test('Bloom water: in the hype a bass hit frees strands once and jolts the rest upwards', () => {
  const rest = run(createRisingWater('standard'), hype, 1), hit = run(createRisingWater('standard'), hype, 1)
  const on = (w: Water) => w.strands.filter(s => s.on).length, before = on(hit)
  updateRisingWater(hit, { ...hype, ring: { age: 1 / 60, strength: 0.35 } }, 1 / 60, false)
  assert.ok(on(hit) >= before + 8 && on(hit) <= before + RISING.hit + 3)
  updateRisingWater(rest, hype, 1 / 60, false)
  const speed = (w: Water) => Math.max(...w.strands.filter(s => s.on && s.top > 0.3).map(s => s.speed))
  for (let i = 2; i < 8; i++) { updateRisingWater(hit, { ...hype, ring: { age: i / 60, strength: 0.35 } }, 1 / 60, false); updateRisingWater(rest, hype, 1 / 60, false) }
  assert.ok(speed(hit) > speed(rest) * 1.15)
  assert.ok(on(hit) < on(rest) + RISING.hit + 3, 'the same hit frees no more')
})

test('Bloom water: when the hype ends every strand lets go and rains back until the lake is still', () => {
  const w = run(createRisingWater('standard'), hype, 6)
  let wettest = 0, dry = 0
  for (let i = 1; i <= 60 * 6; i++) {
    updateRisingWater(w, calm, 1 / 60, false)
    if (i === 1) assert.ok(w.strands.every(s => !s.on || s.falling))
    wettest = Math.max(wettest, w.rain)
    if (!dry && !w.active) dry = i / 60
  }
  assert.ok(dry > 1 && dry < 4, `fell for ${dry.toFixed(1)} s`)
  assert.ok(wettest > 0.3 && w.rain < 0.002, 'below the level at which the lake shader draws dimples')
  assert.ok(run(w, hype, 2).active > 50, 'and it can rise again')
})

test('Bloom water: strands stay above the lake, clear of the monolith and inside their buffers', () => {
  for (const quality of ['standard', 'low', 'high'] as const) {
    const w = createRisingWater(quality)
    for (let i = 0; i < 60 * 12; i++) {
      const on = i % 300 < 240
      updateRisingWater(w, { hyped: on, hype: on ? 1 : 0.3, storm: 1, ring: { age: (i % 20) / 60, strength: 1 }, burst: { age: (i % 300) / 60, strength: 1 } }, i % 90 ? 1 / 60 : 0.4, false)
      assert.ok(w.active <= STRANDS[quality] && w.rain <= 1)
      for (let k = 0; k < w.active * 4; k += 4) {
        const [x, foot, z, top] = w.place.subarray(k, k + 4), light = w.look[k + 2]
        assert.ok(foot >= 0 && top >= foot && light >= 0 && light <= 1)
        assert.ok(z < CAMERA_Z - 2 && Math.hypot(x - MONOLITH.center[0], z - MONOLITH.center[2]) > Math.hypot(MONOLITH.width, MONOLITH.depth) / 2)
      }
    }
  }
  assert.ok(STRANDS.low < STRANDS.standard / 2)
})

test('Bloom water: reduced motion and a broken clock leave nothing in the air', () => {
  const w = run(createRisingWater('standard'), hype, 5)
  updateRisingWater(w, hype, 1 / 60, true)
  assert.equal(w.active, 0); assert.equal(w.rain, 0)
  updateRisingWater(w, hype, Number.NaN, false)
  assert.ok(w.place.every(Number.isFinite) && Number.isFinite(w.rain))
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { LOOP } from '../src/scenes/redline/drive.ts'
import { blades, meadow, meadowPeriod } from '../src/scenes/redline/meadow.ts'
import { addLandmarks, canyon, lake, pass } from '../src/scenes/redline/regions.ts'
import { Facets } from '../src/scenes/redline/shapes.ts'

test('Roadside grass repeats at the route seam and Low keeps a subset on both sides', () => {
  const standard = meadow(false)
  const low = meadow(true)
  assert.equal(LOOP % meadowPeriod, 0)
  assert.ok(low.length < standard.length)
  assert.deepEqual(low, standard.subarray(0, low.length))
  const triangles = blades.length / 9
  assert.ok(standard.length / 4 * triangles <= 140000)
  assert.ok(low.length / 4 * triangles <= 75200)
  const sides = new Set<number>()
  for (let i = 0; i < standard.length; i += 4) {
    const x = standard[i] + 1.9
    const along = standard[i + 1]
    const height = standard[i + 2]
    assert.ok(along >= 0 && along < meadowPeriod)
    assert.ok(Math.abs(x) > 4.85 && height > 0)
    if (Math.abs(x) < 5) assert.ok(height < 0.6)
    if (i < low.length) sides.add(Math.sign(x))
  }
  assert.equal(sides.size, 2)
})

test('Grass has depth above the roots and leaves the painted edge clear when it leans', () => {
  let radius = 0
  const tips: number[] = []
  for (let i = 0; i < blades.length; i += 3) {
    radius = Math.max(radius, Math.hypot(blades[i], blades[i + 2]))
    if (blades[i + 1] > 0.6) tips.push(blades[i + 2])
  }
  assert.ok(Math.max(...tips) - Math.min(...tips) > 0.35)
  const tufts = meadow(false)
  for (let i = 0; i < tufts.length; i += 4) {
    // Allow the widest rotation and a gust bending the tip toward the lane.
    const reach = radius * 1.2 + 0.7 * tufts[i + 2]
    assert.ok(Math.abs(tufts[i] + 1.9) - reach > 3.8)
  }
})

function landmarks(low: boolean) {
  const geometry = new Facets()
  const sails = addLandmarks(geometry, low)
  return { ...geometry.buffers(), sails }
}

test('Each lake reflection uses the matching boat position and mast height on both presets', () => {
  for (const low of [true, false]) {
    const { position, link, sails } = landmarks(low)
    const masts = new Map<number, { x: number, height: number }>()
    for (let i = 0; i < position.length; i += 3) {
      const s = link[i]
      if (s < lake[0] || s >= lake[1]) continue
      const height = position[i + 1]
      if (height > (masts.get(s)?.height ?? 0)) masts.set(s, { x: position[i], height })
    }
    assert.ok(masts.size > 0)
    assert.equal(sails.length, masts.size * 3)
    for (let i = 0; i < sails.length; i += 3) {
      const [x, s, height] = sails.subarray(i, i + 3)
      assert.deepEqual(masts.get(s), { x, height })
      masts.delete(s)
    }
  }
})

test('Redline landmarks follow the route, clear the guard rails and recycle as complete triangles', () => {
  const { position, tint, link } = landmarks(false)
  assert.equal(position.length, tint.length)
  assert.equal(position.length, link.length)
  const stretches = [canyon, lake, pass]
  const banks = stretches.map(() => new Set<number>())
  for (let i = 0; i < position.length; i += 3) {
    const [x, y, z] = [position[i] + 1.9, position[i + 1], position[i + 2]]
    const s = link[i]
    const region = stretches.findIndex(([start, end]) => s >= start && s < end)
    assert.ok(region >= 0)
    banks[region].add(Math.sign(x))
    assert.ok(Math.abs(x) > 6.55)
    // Out of sight before the shader wraps behind the car or sinks into the ground.
    assert.ok(Math.abs(z) < 45 && y < 56)
    assert.equal(link[i + 2], LOOP)
    assert.equal(s, link[i - i % 9])
  }
  for (const sides of banks) assert.equal(sides.size, 2)
})

test('Low retains the same canyon, lake and near pines and omits only distant pines', () => {
  const standard = landmarks(false)
  const low = landmarks(true)
  assert.ok(low.position.length < standard.position.length)
  assert.ok(standard.position.length / 9 <= 120000 && low.position.length / 9 <= 100000)
  for (const key of ['position', 'tint', 'link'] as const) {
    assert.deepEqual(low[key], standard[key].subarray(0, low[key].length))
  }
  for (let i = low.position.length; i < standard.position.length; i += 3) {
    assert.ok(standard.link[i] >= pass[0])
    assert.ok(Math.abs(standard.position[i] + 1.9) > 27)
  }
})

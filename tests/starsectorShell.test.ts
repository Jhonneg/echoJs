import test from 'node:test'
import assert from 'node:assert/strict'
import { shellGeometry, strikable, strikePlates } from '../src/scenes/starsector/shell.ts'
import { createStrikes, launchStrike, STRIKE_COUNT, STRIKE_GAP, advanceStrikes } from '../src/scenes/starsector/strikes.ts'

const high = shellGeometry('high'), low = shellGeometry('low')

test('the Shell stays light enough to load, and lighter still on Low', () => {
  const triangles = (x: typeof high) => x.geometry.getAttribute('position').count / 3
  assert.ok(triangles(high) < 20_000, `${triangles(high)} triangles`)
  assert.ok(triangles(low) < triangles(high) / 2, `${triangles(low)} triangles on Low`)
})

test('its geometry is whole, and the same every time', () => {
  const again = shellGeometry('low').geometry
  for (const { geometry } of [high, low]) {
    const { count } = geometry.getAttribute('position')
    for (const name of ['position', 'normal', 'panel', 'plate', 'away', 'turned']) {
      const attribute = geometry.getAttribute(name)
      assert.equal(attribute.count, count, name)
      assert.ok(Array.from(attribute.array).every(Number.isFinite), name)
    }
  }
  for (const name of ['position', 'panel', 'plate', 'away', 'turned']) assert.deepEqual(again.getAttribute(name).array, low.geometry.getAttribute(name).array)
})

test('bass hits light only whole plates that are really there, at every window shape', () => {
  const plate = high.geometry.getAttribute('plate'), position = high.geometry.getAttribute('position'), panel = high.geometry.getAttribute('panel')
  const near = new Map<number, number>()
  for (let i = 0; i < high.wall * 3; i += 3) {
    if (position.getZ(i) > 0.66 && panel.getX(i) < 0) near.set(plate.getX(i), (near.get(plate.getX(i)) ?? 0) + 1)
  }
  for (const aspect of [0.46, 0.56, 0.75, 1, 1.33, 1.6, 1.78, 2.4]) {
    const plates = strikable(aspect)
    assert.ok(plates.length > 0, `${aspect}: every hit has somewhere to land`)
    for (const p of plates) assert.ok((near.get(p) ?? 0) > 200, `${aspect}: plate ${p} is solid and near`)
  }
})

test('each strike keeps its plate until its slot is used again', () => {
  const strikes = createStrikes(), plates = [3, 5, 8, 13], out = new Float32Array(STRIKE_COUNT), seen = new Set<number>()
  strikePlates(out, strikes, plates)
  assert.deepEqual([...out], new Array(STRIKE_COUNT).fill(0), 'nothing before the first hit')
  for (let hit = 0; hit < 40; hit++) {
    const before = out.slice()
    launchStrike(strikes, 1)
    strikePlates(out, strikes, plates)
    const slot = hit % STRIKE_COUNT
    for (let i = 0; i < STRIKE_COUNT; i++) if (i !== slot) assert.equal(out[i], before[i])
    assert.ok(plates.includes(out[slot]))
    seen.add(out[slot])
    advanceStrikes(strikes, STRIKE_GAP)
  }
  assert.equal(seen.size, plates.length, 'every plate takes its turn')
})

test('cracks line up from one triangle to the next, also in the corners where three plates meet', () => {
  for (const { geometry, wall } of [high, low]) {
    const position = geometry.getAttribute('position'), away = geometry.getAttribute('away'), seen = new Map<string, number>()
    let shared = 0
    for (let i = 0; i < wall * 3; i++) {
      if (position.getZ(i) < 0.6) continue
      const key = [position.getX(i), position.getY(i), position.getZ(i)].map(x => Math.round(x * 1e4) + 0).join()
      // How far this point is from a crack, as the shader works it out.
      const [a, b] = [away.getX(i), away.getY(i), away.getZ(i), away.getW(i)].sort((p, q) => p - q), gap = b - a, before = seen.get(key)
      if (before !== undefined) {
        shared++
        assert.ok(Math.abs(before - gap) < 1e-4 || Math.min(before, gap) > 0.05, `${key}: ${before} and ${gap}`)
      }
      seen.set(key, gap)
    }
    assert.ok(shared > 1000)
  }
})

import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import test from 'node:test'
import { meadowPlants, plantsDrawn, thinMeadow } from '../src/scenes/lavender-day/meadowGeometry.ts'

const folder = 'public/models/lavender-day/'
const read = () => { const file = readFileSync(folder + 'meadow-plants.bin'); return file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer }

test('the meadow holds every kind of plant, with finite places and valid shapes', () => {
  const plants = meadowPlants(read())
  assert.deepEqual(new Set(plants.map(plant => plant.kind)), new Set(['lavender', 'grass', 'leaves', 'yarrow', 'oats']))
  assert.ok(plants.some(plant => plant.whole))
  for (const { geometry, count, triangles } of plants) {
    const place = geometry.getAttribute('place'), position = geometry.getAttribute('position'), index = geometry.getIndex()!
    assert.equal(place.count, count); assert.equal(geometry.getAttribute('lift').count, count)
    assert.equal(geometry.getAttribute('paint').count, position.count); assert.equal(index.count, triangles * 3)
    assert.ok(Number.isInteger(triangles) && triangles > 0)
    for (let i = 0; i < index.count; i++) assert.ok(index.getX(i) < position.count)
    for (let i = 0; i < count; i++) {
      const x = place.getX(i) * 16, y = place.getY(i) * 16, height = place.getW(i) * 2
      assert.ok(Number.isFinite(x) && y > 1.5 && y < 13.1 && height > .02 && height < 2, `${x} ${y} ${height}`)
      assert.ok(Math.abs(x) < .552 * y + 1.201 * height) // near enough to the frame to be worth drawing
    }
    for (let i = 0; i < position.count; i++) assert.ok(position.getZ(i) * 1.1 >= -.2 && position.getZ(i) <= 1)
  }
})

test('Standard and Low stay within their budgets', () => {
  const plants = meadowPlants(read())
  const total = (low: boolean) => plants.reduce(([n, t], plant) => { const drawn = plantsDrawn(plant, low); return [n + drawn, t + drawn * plant.triangles] }, [0, 0])
  const [standard, triangles] = total(false), [few, fewTriangles] = total(true)
  assert.ok(standard <= 60_000 && triangles <= 425_000, `${standard} plants, ${triangles} triangles`)
  assert.ok(few < standard * .52 && fewTriangles < triangles * .56, `${few} plants, ${fewTriangles} triangles`)
  thinMeadow(plants, true)
  for (const plant of plants) assert.equal(plant.geometry.instanceCount, plant.whole ? plant.count : Math.ceil(plant.count * .48))
  thinMeadow(plants, false)
  for (const plant of plants) assert.equal(plant.geometry.instanceCount, plant.count)
})

test('a damaged file is refused and the downloads stay small', () => {
  const data = read(), longer = new Uint8Array(data.byteLength + 4)
  longer.set(new Uint8Array(data))
  assert.throws(() => meadowPlants(longer.buffer), /Unexpected Lavender Peaks meadow/)
  assert.ok(statSync(folder + 'meadow-plants.bin').size + statSync(folder + 'meadow-slope.webp').size < 1_400_000)
})

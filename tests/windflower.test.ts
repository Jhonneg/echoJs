import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { meadowGeometry, moonFrame, rangeGeometry, windflowerFrame } from '../src/scenes/lavender-peaks/windflowerGeometry.ts'

function load(file: string) {
  return new Uint8Array(readFileSync('public/models/windflower/' + file)).buffer
}

test('the Blender camera crop keeps the moon circular and visible', () => {
  for (const aspect of [390/844, 4/3, 16/9, 21/9, 32/9]) {
    const [sx, sy, x, y] = windflowerFrame(aspect)
    assert.ok(Math.abs(sx * aspect - sy * 16/9) < 1e-8)
    const [mx, my, radius] = moonFrame(aspect)
    assert.ok((Math.abs(mx-x) + radius*9/16) * sx < 1)
    assert.ok((Math.abs(my-y) + radius) * sy < 1)
    assert.ok(my-radius > .63, 'clear of the saddle')
  }
})

test('all seven ridges and the instanced meadow decode from the shipped Blender assets', () => {
  const terrain = rangeGeometry(load('ranges.bin'))
  const { plants, pollen } = meadowGeometry(load('flowers.bin'))
  assert.equal(terrain.attributes.position.count, 7*321*9)
  assert.equal(pollen.attributes.position.count, 170)
  assert.deepEqual(plants.map(p => p.count), [14593,224,459,96])
  for (const { geometry, count } of plants) {
    assert.equal(geometry.attributes.root.count, count)
    assert.equal(geometry.attributes.petal.count, geometry.attributes.position.count)
    assert.ok(geometry.index && Math.max(...geometry.index.array) < geometry.attributes.position.count)
    for (let i = 0; i < count; i++) {
      assert.ok(geometry.attributes.root.getY(i) > 0)
      assert.ok(geometry.attributes.stalk.getX(i) > 0)
    }
  }
})

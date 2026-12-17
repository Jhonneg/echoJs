import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { meadowGeometry, moonFrame, rangeGeometry, windflowerFrame } from '../src/scenes/lavender-peaks/windflowerGeometry.ts'
import * as shader from '../src/scenes/lavender-peaks/windflowerShaders.ts'

function load(file: string) {
  return new Uint8Array(readFileSync('public/models/windflower/' + file)).buffer
}

test('the Blender camera crop keeps the moon circular and visible', () => {
  for (const aspect of [390/844, 4/3, 16/9, 21/9, 32/9]) {
    const [sx, sy, x, y] = windflowerFrame(aspect)
    assert.ok(Math.abs(sx * aspect - sy * 16/9) < 1e-8)
    const [mx, my, radius] = moonFrame
    assert.ok((Math.abs(mx-x) + radius*9/16) * sx < 1)
    assert.ok((Math.abs(my-y) + radius) * sy < 1)
    assert.ok(my-radius > .63, 'clear of the saddle')
  }
})

test('all seven ridges and the instanced meadow decode from the shipped Blender assets', () => {
  const terrain = rangeGeometry(load('ranges.bin'))
  const { plants, fireflies } = meadowGeometry(load('flowers.bin'))
  assert.equal(terrain.attributes.position.count, 7*321*9)
  const slope = terrain.attributes.slope
  assert.equal(slope.count, terrain.attributes.position.count)
  for (let i = 0; i < slope.count; i++) {
    assert.equal(slope.getX(i), Math.floor(i / (321*9)))
    assert.equal(slope.getY(i), (Math.floor(i / 321) % 9) / 8)
  }
  assert.equal(fireflies.attributes.position.count, 12)
  for (let i = 0; i < 12; i++) {
    assert.ok(fireflies.attributes.radius.getX(i) > 0)
    assert.ok(fireflies.attributes.position.getY(i) > 0)
  }
  assert.deepEqual(plants.map(p => p.count), [14593,224,459,96,63,1125])
  for (const { geometry, count } of plants) {
    assert.equal(geometry.attributes.root.count, count)
    assert.equal(geometry.attributes.petal.count, geometry.attributes.position.count)
    assert.equal(geometry.attributes.headTint.count, count)
    assert.ok(geometry.index && Math.max(...geometry.index.array) < geometry.attributes.position.count)
    const tint = geometry.attributes.headTint
    for (let i = 0; i < count; i++) {
      assert.ok(geometry.attributes.root.getY(i) > 0)
      assert.ok(geometry.attributes.stalk.getX(i) > 0)
      for (const channel of [tint.getX(i), tint.getY(i), tint.getZ(i)])
        assert.ok(Number.isFinite(channel) && channel > 0)
    }
  }
})

test('LP-M1: the moon ignores the bass pulse; only the travelling wave uses the halo uniform', () => {
  const sky = shader.skyFragment
  assert.ok(!/halo\.x/.test(sky), 'no shader reads the removed pulse')
  for (const [name, source] of Object.entries(shader)) if (typeof source === 'string') assert.ok(!/halo\.x/.test(source), name)
  assert.match(sky, /halo\.y/)
})

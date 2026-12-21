import assert from 'node:assert/strict'
import test from 'node:test'
import { beachSlope, cloudNoise, eyeHeight, framing, horizon, seaBed } from '../src/scenes/delirium/environment.ts'

test('both tide meshes face up and cover the near beach through the harbour', () => {
  const counts = [false, true].map(low => {
    const mesh = seaBed(low)
    const positions = mesh.getAttribute('position')
    const index = mesh.getIndex()!
    assert.ok(positions.count < 65536)
    assert.ok(-positions.getZ(0) < eyeHeight / (1 - horizon))
    assert.ok(-positions.getZ(positions.count - 1) > 300)
    for (let i = 0; i < index.count; i += 3) {
      const a = index.getX(i), b = index.getX(i+1), c = index.getX(i+2)
      const x = positions.getX(a), z = positions.getZ(a)
      assert.ok((positions.getZ(b)-z)*(positions.getX(c)-x) > (positions.getX(b)-x)*(positions.getZ(c)-z))
    }
    return positions.count
  })
  assert.ok(counts[1] < counts[0] / 2)
  assert.ok(eyeHeight > beachSlope * 15.8)
})

test('the grid resolves the central waterline and covers the wide view at both quality levels', () => {
  const aspect = 21 / 9
  const halfWidth = Math.tan(framing(aspect).fov * Math.PI / 360) * aspect
  for (const low of [false, true]) {
    const positions = seaBed(low).getAttribute('position')
    // At x = 0 the undisturbed beach meets the water at z = -15.8.
    const spacing = low ? .5 : .3
    let previous = 0, found = false
    for (let i = 0; i < positions.count; i++) {
      const d = -positions.getZ(i)
      if (i === 0 || positions.getZ(i-1) !== -d) {
        assert.ok(positions.getX(i) <= -halfWidth*d - 1.55)
      }
      if (i === positions.count-1 || positions.getZ(i+1) !== -d) {
        assert.ok(positions.getX(i) >= halfWidth*d + 1.55)
      }
      if (positions.getX(i) !== 0) continue
      if (previous < 15.8 && d >= 15.8) {
        assert.ok(d-previous < spacing)
        assert.ok(positions.getX(i+1) < spacing)
        found = true
      }
      previous = d
    }
    assert.ok(found)
  }
})

test('the skyline and palm crown keep their place in the perspective frame', () => {
  for (const aspect of [390/844, 1, 16/9, 21/9]) {
    const { fov, coastScale, cityScale, cityX, coastX } = framing(aspect)
    const span = 2 * Math.tan(fov * Math.PI / 360) * aspect
    const city = .5 + (cityX + cityScale * 319) / (265 * span)
    const palm = .5 + (coastX + coastScale * 21.7) / (40 * span)
    assert.ok(Math.abs(city - .2) < .001)
    assert.ok(Math.abs(palm - .84) < .001)
  }
})

test('the same density field is available after leaving and re-entering Delirium', () => {
  const a = cloudNoise(), b = cloudNoise()
  assert.deepEqual(a.image.data, b.image.data)
  assert.equal(a.image.data?.length, 64 ** 3)
})

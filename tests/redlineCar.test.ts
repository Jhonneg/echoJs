import test from 'node:test'
import assert from 'node:assert/strict'
import { addCoachwork, axles, lampOffsets, wheelBuffers } from '../src/scenes/redline/coachwork.ts'
import parts from '../src/scenes/redline/coachwork.json' with { type: 'json' }
import { RADIUS } from '../src/scenes/redline/drive.ts'
import { Facets } from '../src/scenes/redline/shapes.ts'

test('Blender coachwork fits the body, with only the deployed wing above the roof', () => {
  const car = new Facets()
  const firstWingVertex = addCoachwork(car)
  const { position, tint } = car.buffers()
  assert.equal(position.length, tint.length)
  assert.ok(tint.every(Number.isFinite))
  assert.equal(firstWingVertex % 3, 0)
  let moving = 0
  for (let i = 0; i < position.length; i += 3) {
    const [x, y, z] = position.subarray(i, i + 3)
    assert.ok(Math.abs(x) <= 1.06 && y > 0.14 && z > 0.6 && z <= 2.321)
    if (i < firstWingVertex * 3) assert.ok(y < 1)
    else if (y > 1.3) {
      assert.ok(y - 0.5 < 0.96)
      moving++
    }
  }
  assert.ok(moving > 0)
})

test('The rolling tyre matches the driving radius and the rim stays inside the wheel well', () => {
  const { position, tint } = wheelBuffers()
  assert.equal(position.length, tint.length)
  assert.ok(tint.every(channel => channel >= 0 && channel <= 1))
  let radius = 0
  for (let i = 0; i < position.length; i += 3) {
    const [x, y, z] = position.subarray(i, i + 3)
    radius = Math.max(radius, Math.hypot(y, z))
    assert.ok(Math.abs(x) < 0.202)
  }
  assert.ok(Math.abs(radius - RADIUS) < 0.001)
})

test('Ground lighting anchors fit the tyre tread and both rear light recesses', () => {
  const { position } = wheelBuffers()
  const tread: number[] = []
  for (let i = 0; i < position.length; i += 3) {
    if (Math.abs(position[i + 1] + RADIUS) < .001) tread.push(position[i])
  }
  assert.ok(Math.min(...tread) < 0 && Math.max(...tread) > 0)
  for (const axle of axles) {
    assert.ok(axle.x + Math.max(...tread) < 1.02, 'contact stays within the chassis shadow')
    assert.ok(Math.abs(axle.z) + RADIUS < 2.15)
  }

  // The smoked backing on each side is 587 mm wide, centred at 615 mm.
  const halfWidth = Math.max(...parts.lens.vertices.map(([x]) => Math.abs(x))) / 1000
  const [inner, outer] = lampOffsets
  assert.ok(inner - halfWidth >= .615 - .587 / 2)
  assert.ok(outer + halfWidth <= .615 + .587 / 2)
  assert.ok(outer - inner > 2 * halfWidth, 'the two lenses stay distinct')
})

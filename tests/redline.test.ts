import test from 'node:test'
import assert from 'node:assert/strict'
import { advance, chassisPose, framing, LOOP, RADIUS, SPEED } from '../src/scenes/redline/drive.ts'
import { paints } from '../src/scenes/redline/paint.ts'
import { sceneNames } from '../src/scenes/scene.ts'

test('Redline cruises at 55 km/h independently of frame rate and limits stalls', () => {
  for (const hz of [30, 60, 120]) {
    let s = 0
    for (let frame = 0; frame < hz * 30; frame++) s = advance(s, 1 / hz)
    assert.ok(Math.abs(s - (30 * 55) / 3.6) < 1e-7)
    assert.ok(Math.abs(chassisPose(s).wheel * RADIUS + s) < 1e-7)
  }
  assert.equal(advance(5, -1), 5)
  assert.equal(advance(5, NaN), 5)
  assert.equal(advance(0, 8), SPEED * 0.1)
})

test('Wheel rotation, suspension and bend direction meet at the road seam', () => {
  const start = chassisPose(0),
    end = chassisPose(LOOP)
  assert.ok(Math.abs(advance(LOOP - 0.5, 0.1) - (SPEED * 0.1 - 0.5)) < 1e-9)
  assert.ok(Math.abs(Math.cos(end.wheel) - 1) < 1e-9)
  for (const key of ['turn', 'pitch', 'heave'] as const) assert.ok(Math.abs(start[key] - end[key]) < 1e-9)
})

test('The rear occupies about 40% on desktop and fits narrow and wide screens', () => {
  for (const aspect of [390 / 844, 1, 1.6, 16 / 9, 21 / 9, 32 / 9]) {
    const { fov, z, height } = framing(aspect)
    const tan = Math.tan((fov * Math.PI) / 360)
    const width = 1.04 / ((z - 2.16) * tan * aspect)
    assert.ok(width <= 0.761)
    if (aspect >= 1.6 && aspect <= 16 / 9) assert.ok(Math.abs(width - 0.4) < 0.01)
    assert.ok(Math.atan(height / (z - 1.64)) - 0.075 < (fov * Math.PI) / 360)
  }
})
test('Redline is selectable with six distinct factory paints and red as default', () => {
  assert.equal(sceneNames.redline, 'Redline')
  assert.equal(paints[0][0], 'Racing red')
  assert.equal(new Set(paints.map(([, hex]) => hex)).size, 6)
})

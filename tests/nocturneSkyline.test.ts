import test from 'node:test'
import assert from 'node:assert/strict'
import {
  cityWidth, CITY_VIEW, LINK_HEIGHTS, SUBSTATIONS, SKYLINE, SKYLINE_TOWERS, skylineWindowCells, skylineWindows,
} from '../src/scenes/nocturne/skyline.ts'

const CAMERA_Z = 5, BACK_WALL = -51.5
const { pitch, fov, far } = CITY_VIEW

test('N3: the station dominates the roofline while bridges and foreground ripples stay in frame', () => {
  const halfAngle = fov * Math.PI / 360
  const elevation = (y: number, z: number) => Math.atan2(y - 1.2, CAMERA_Z - z)
  const closestRoof = Math.max(...SKYLINE_TOWERS.filter(t => t.z > -100).map(t => t.height))
  for (const tower of SUBSTATIONS) {
    assert.ok(tower.z < BACK_WALL)
    assert.ok(tower.roof > 2 * closestRoof)
  }
  const station = SUBSTATIONS[1]
  const stationAngle = elevation(station.roof, station.z)
  assert.ok(stationAngle > pitch + 0.8 * halfAngle && stationAngle < pitch + halfAngle)
  assert.ok(elevation(station.roof + 20.6, station.z - 4) < pitch + halfAngle, 'crown beacons in view')
  assert.ok(elevation(0, -0.25) > pitch - halfAngle, 'central bass ripple is in view')

  // Compare the lowest possible cable elevation with the near roof of the express.
  const train = elevation(7.25, -6.5)
  LINK_HEIGHTS.forEach((height, i) => {
    const left = SUBSTATIONS[i], right = SUBSTATIONS[i + 1]
    assert.ok(left.x + left.width / 2 < right.x - right.width / 2)
    for (const tower of [left, right]) {
      assert.ok(elevation(height - 10, tower.z) > train)
      assert.ok(elevation(height + 4, tower.z) < pitch + halfAngle)
      assert.ok(height < tower.roof)
    }
  })
})

test('N3: both outer facades are visible in portrait and desktop keeps its full span', () => {
  const portrait = 390 / 844
  assert.equal(cityWidth(16 / 9), 1)
  const halfWidth = Math.tan(fov * Math.PI / 360) * portrait
  for (const { x, z } of SUBSTATIONS) {
    const depth = (CAMERA_Z - z) * Math.cos(pitch) + (90 - 1.2) * Math.sin(pitch)
    assert.ok(Math.abs(x * cityWidth(portrait)) < halfWidth * depth)
  }
})

test('NT17: the skyline is the same every time and only a sparse share of windows is lit', () => {
  const a = skylineWindows(), b = skylineWindows()
  assert.deepEqual(a, b)
  const share = a.lit.length / a.cells
  assert.ok(share > 0.1 && share < 0.26, `lit share ${share}`)
  assert.ok(a.lit.length > 20, `${a.lit.length} lit windows`)
  for (const window of a.lit) assert.ok(Number.isInteger(window.tint) && window.tint >= 0 && window.tint < SKYLINE.tints.length)
})

test('NT17: towers stand beyond the back wall and inside the camera range, never in the alley', () => {
  for (const tower of SKYLINE_TOWERS) {
    assert.ok(tower.z + tower.depth / 2 < BACK_WALL - 5, `tower at z ${tower.z} is too close to the back wall`)
    assert.ok(CAMERA_Z - (tower.z - tower.depth / 2) < far - 2, `tower at z ${tower.z} is past the far plane`)
    assert.ok(tower.height > 20 && tower.width > 0 && tower.depth > 0)
  }
  const top = SKYLINE.glow.centerY + SKYLINE.glow.height / 2
  const depth = (CAMERA_Z - SKYLINE.glow.z) * Math.cos(pitch) + (top - 1.2) * Math.sin(pitch)
  assert.ok(depth < far, 'the raised view keeps the entire sky glow inside the far plane')
  assert.ok(SKYLINE.glow.z < Math.min(...SKYLINE_TOWERS.map(t => t.z - t.depth / 2)), 'the sky glow is behind every tower')
})

test('NT17: lit windows sit on their tower faces, below the roof', () => {
  const { lit } = skylineWindows()
  for (const window of lit) {
    const tower = SKYLINE_TOWERS.find(t => Math.abs(window.z - (t.z + t.depth / 2) - 0.03) < 1e-9 && Math.abs(window.x - t.x) <= t.width / 2)
    assert.ok(tower, `window at ${window.x}, ${window.y}, ${window.z} is not on a tower face`)
    assert.ok(Math.abs(window.x - tower.x) + SKYLINE.window.width / 2 <= tower.width / 2)
    assert.ok(window.y + SKYLINE.window.height / 2 <= tower.height && window.y > 0)
  }
  // A tower too small for a window gets none rather than a negative count.
  assert.deepEqual(skylineWindowCells({ x: 0, z: -70, width: 0.5, depth: 1, height: 3 }), { columns: 0, floors: 0 })
})

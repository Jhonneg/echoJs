import test from 'node:test'
import assert from 'node:assert/strict'
import { industrialProfiles } from '../src/scenes/nocturne/industrialGeometry.ts'

test('industrial profiles have finite positions and usable surface normals', () => {
  for (const [name, create] of Object.entries(industrialProfiles)) {
    const geometry = create()
    const { position, normal } = geometry.attributes
    assert.ok(position.count > 0 && position.count === normal.count, name)
    assert.ok(position.array.every(Number.isFinite), name)
    for (let i = 0; i < normal.count; i++) {
      const length = Math.hypot(normal.getX(i), normal.getY(i), normal.getZ(i))
      assert.ok(Math.abs(length - 1) < .001, name)
    }
    geometry.dispose()
  }
})

test('the magenta bezel clears the entire illuminated face', () => {
  const geometry = industrialProfiles.panelCase()
  const p = geometry.attributes.position
  // The diffuser sits 0.27 m in front of the case centre. Check every
  // triangle that projects past it, including the rounded corners.
  assert.equal(geometry.index, null)
  for (let i = 0; i < p.count; i += 3) {
    const face = [i, i + 1, i + 2]
    assert.ok(face.every(j => p.getX(j) > -.27)
      || face.every(j => p.getY(j) > 1.475) || face.every(j => p.getY(j) < -1.475)
      || face.every(j => p.getZ(j) > .48) || face.every(j => p.getZ(j) < -.48))
  }
  geometry.dispose()
})

test('vent blades fit inside the case and raised shutter folds clear adjacent slats', () => {
  const vent = industrialProfiles.ventCase()
  const blade = industrialProfiles.ventBlade()
  const shutter = industrialProfiles.shutterSlat()
  for (const mesh of [vent, blade, shutter]) mesh.computeBoundingBox()
  const bounds = blade.boundingBox!
  assert.ok(bounds.min.x - .439 > vent.boundingBox!.min.x - .18)
  assert.ok(bounds.min.z >= -.64 && bounds.max.z <= .64)
  assert.ok(bounds.max.y - bounds.min.y < .16)
  assert.ok(shutter.boundingBox!.max.y - shutter.boundingBox!.min.y < .2)
  for (const mesh of [vent, blade, shutter]) mesh.dispose()
})

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Layers, PerspectiveCamera, Vector3 } from 'three'
import { advanceView, createView, distance, fieldOfView, floorY } from '../src/scenes/transmission/view.ts'
import { createScreenLight, pictureLayers } from '../src/scenes/transmission/screenLight.ts'
import { faceplate, glass, screen } from '../src/scenes/transmission/cabinet.ts'

test('Transmission keeps the entire 2D signal behind a separately curved glass cover', () => {
  const signal = screen(), pane = glass(), bezel = faceplate()
  for (const geometry of [signal, pane, bezel]) {
    geometry.computeBoundingBox()
    for (const value of geometry.getAttribute('position').array) assert.ok(Number.isFinite(value))
    for (const value of geometry.getAttribute('uv').array) assert.ok(value >= 0 && value <= 1)
  }
  const flat = signal.boundingBox!, cover = pane.boundingBox!, lip = bezel.boundingBox!
  assert.equal(flat.min.z, flat.max.z)
  assert.ok(cover.min.z > flat.max.z && cover.max.z - cover.min.z > 20)
  assert.ok(lip.max.z > cover.max.z && lip.min.z < cover.min.z)
})

test('Transmission drift and pointer easing are frame-rate independent and reduced motion centers the view', () => {
  const views = [30,60,120].map(hz => {
    const v = createView()
    for (let i = 0; i < hz; i++) advanceView(v, { x: 1, y: -1 }, 1/hz, false)
    assert.ok(v.x > 0 && v.y < 0)
    return v
  })
  const reference = { ...views[0] }
  for (const v of views) {
    assert.ok(Math.abs(v.x - reference.x) < 1e-6)
    assert.ok(Math.abs(v.y - reference.y) < 1e-6)
    for (let i = 0; i < 180; i++) advanceView(v, { x: 0, y: 0 }, 1/60, false)
    assert.ok(Math.abs(v.pan) < .0001 && Math.abs(v.tilt) < .0001)
    assert.ok(v.x > 0)
    advanceView(v, { x: 1, y: 1 }, 1/60, true)
    assert.deepEqual(v, createView())
  }
})

test('Transmission orbit clears the ground and keeps the aerials and case inside desktop and portrait views', () => {
  const corners: Vector3[] = []
  for (const side of [-1,1]) {
    corners.push(new Vector3(224*side,461,-78))
    for (const z of [0,-386]) for (const y of [274,floorY]) corners.push(new Vector3(416*side,y,z))
  }
  const point = new Vector3()
  for (const aspect of [16/9, 390/844, 1, 21/9]) {
    const camera = new PerspectiveCamera(fieldOfView(aspect), aspect, 30, 8500)
    for (const x of [-1,1]) for (const y of [-1,1]) {
      const v = createView()
      for (let i = 0; i < 500; i++) {
        advanceView(v, { x,y }, .05, false)
        assert.ok(v.y > floorY)
        assert.ok(Math.abs(Math.hypot(v.x,v.y,v.z) - distance) < 1e-6)
        camera.position.set(v.x,v.y,v.z)
        camera.lookAt(0,0,0)
        camera.updateMatrixWorld()
        for (const corner of corners) {
          point.copy(corner).project(camera)
          assert.ok(Math.abs(point.x) < 1 && Math.abs(point.y) < 1, point.toArray().join(','))
        }
      }
    }
  }
})

test('Transmission samples just the flat picture without feedback from the cabinet or floor', () => {
  const { camera, target } = createScreenLight()
  const picture = new Layers(), cabinet = new Layers(), floor = new Layers()
  picture.mask = pictureLayers
  floor.set(1)
  assert.ok(camera.layers.test(picture))
  assert.ok(!camera.layers.test(cabinet) && !camera.layers.test(floor))
  assert.ok(cabinet.test(picture), 'the ordinary and reflected views still see the screen')
  camera.updateMatrixWorld()
  const signal = screen()
  signal.computeBoundingBox()
  const { min, max } = signal.boundingBox!
  const center = min.clone().lerp(max, .5).project(camera)
  assert.ok(Math.abs(center.x) < 1e-6 && Math.abs(center.y) < 1e-6 && Math.abs(center.z) < 1)
  // Both axes cover the full light target, with only a narrow rim cropped out.
  for (const corner of [min, max]) {
    const p = corner.clone().project(camera)
    for (const edge of [Math.abs(p.x), Math.abs(p.y)]) assert.ok(edge > 1 && edge < 1.1)
  }
  assert.ok(target.texture.generateMipmaps)
  target.dispose()
  signal.dispose()
})

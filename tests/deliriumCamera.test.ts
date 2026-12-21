import assert from 'node:assert/strict'
import test from 'node:test'
import { createBayView, updateBayView } from '../src/scenes/delirium/cameraMotion.ts'

const corner = { x: 1, y: -1 }
const center = { x: 0, y: 0 }

test('mouse tracking accelerates, eases to rest and returns exactly to the original view', () => {
  const view = createBayView()
  const step = () => updateBayView(view, corner, 16/9, 1/60, false)
  step()
  const first = view.x
  step()
  assert.ok(first > 0 && view.x - first > first)
  for (let i = 0; i < 120; i++) {
    step()
    assert.ok(view.x <= 1.55 && view.y >= -.32)
  }
  assert.deepEqual(view, { x: 1.55, y: -.32, vx: 0, vy: 0 })
  for (let i = 0; i < 120; i++) updateBayView(view, center, 16/9, 1/60, false)
  assert.deepEqual(view, createBayView())
})

test('reversals keep their timing at 30, 60 and 120 fps', () => {
  function track(fps: number) {
    const view = createBayView()
    for (const aim of [corner, { x: -1, y: 1 }, center]) {
      for (let i = 0; i < fps / 5; i++) updateBayView(view, aim, 16/9, 1/fps, false)
    }
    return view
  }
  const expected = track(60)
  for (const fps of [30, 120]) {
    const view = track(fps)
    for (const key of ['x','y','vx','vy'] as const) assert.ok(Math.abs(view[key] - expected[key]) < 1e-10)
  }
})

test('portrait shortens lateral motion and reduced motion cancels all momentum', () => {
  const view = createBayView()
  for (let i = 0; i < 120; i++) updateBayView(view, { x: 5, y: -4 }, .5, 1/60, false)
  assert.deepEqual(view, { x: .525, y: -.32, vx: 0, vy: 0 })
  updateBayView(view, center, .5, 1/60, false)
  assert.ok(view.vx < 0 && view.vy > 0)
  updateBayView(view, corner, .5, 0, true)
  assert.deepEqual(view, createBayView())
})

test('a suspended frame cannot jump the camera across the bay', () => {
  const view = createBayView()
  const reference = createBayView()
  updateBayView(view, corner, 16/9, 90, false)
  updateBayView(reference, corner, 16/9, .05, false)
  assert.deepEqual(view, reference)
})

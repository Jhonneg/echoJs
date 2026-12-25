import assert from 'node:assert/strict'
import { test } from 'node:test'
import { sceneNames, sceneOrder, stepScene, type SceneId } from '../src/scenes/scene.ts'

test('menu order lists every landscape exactly once, in the approved order', () => {
  assert.deepEqual([...sceneOrder], ['nocturne', 'bloom', 'lavender-peaks', 'crimson-horizon', 'starsector', 'redline', 'delirium', 'transmission'])
  assert.deepEqual([...sceneOrder].sort(), (Object.keys(sceneNames) as SceneId[]).sort())
})

test('stepping follows the menu order and wraps at both ends', () => {
  assert.equal(stepScene('nocturne', 1), 'bloom')
  assert.equal(stepScene('bloom', -1), 'nocturne')
  assert.equal(stepScene('redline', 1), 'delirium')
  assert.equal(stepScene('delirium', 1), 'transmission')
  assert.equal(stepScene('transmission', 1), 'nocturne')
  assert.equal(stepScene('nocturne', -1), 'transmission')
  // A full lap in either direction visits every landscape and returns to the start.
  for (const step of [1, -1] as const) {
    const seen: SceneId[] = []
    let id: SceneId = 'bloom'
    for (let i = 0; i < sceneOrder.length; i++) { id = stepScene(id, step); seen.push(id) }
    assert.equal(id, 'bloom')
    assert.equal(new Set(seen).size, sceneOrder.length)
  }
})

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { renderedQuality } from '../src/engine/quality.ts'
import { sceneNames, supportsHighQuality, type SceneId } from '../src/scenes/scene.ts'

test('High renders only where the landscape supports it; other choices pass through', () => {
  assert.equal(renderedQuality('high', true), 'high')
  assert.equal(renderedQuality('high', false), 'standard')
  for (const supportsHigh of [true, false]) {
    assert.equal(renderedQuality('standard', supportsHigh), 'standard')
    assert.equal(renderedQuality('low', supportsHigh), 'low')
  }
})

test('only Nocturne has a High setting today', () => {
  const ids = Object.keys(sceneNames) as SceneId[]
  assert.deepEqual(ids.filter(supportsHighQuality), ['nocturne'])
})

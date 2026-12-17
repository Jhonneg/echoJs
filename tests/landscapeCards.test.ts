import assert from 'node:assert/strict'
import { statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'
import { landscapePictures } from '../src/components/landscapeCards.ts'
import { sceneOrder } from '../src/scenes/scene.ts'

test('UI11: every landscape has a card picture, in menu order, small enough to load on opening', () => {
  assert.deepEqual(Object.keys(landscapePictures).sort(), [...sceneOrder].sort())
  let total = 0
  for (const id of sceneOrder) {
    const file = fileURLToPath(landscapePictures[id])
    assert.match(file, new RegExp(`/src/assets/landscapes/${id}\\.webp$`))
    const bytes = statSync(file).size
    assert.ok(bytes > 2_000 && bytes < 80_000, `${id}: ${bytes} bytes`)
    total += bytes
  }
  assert.ok(total < 300_000, `all pictures: ${total} bytes`)
})

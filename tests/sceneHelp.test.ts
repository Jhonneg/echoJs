import assert from 'node:assert/strict'
import { test } from 'node:test'
import { sceneHelp } from '../src/components/sceneHelp.ts'
import { sceneOrder } from '../src/scenes/scene.ts'

test('every landscape has a reaction list with no empty or repeated triggers', () => {
  assert.deepEqual(Object.keys(sceneHelp).sort(), [...sceneOrder].sort())
  for (const id of sceneOrder) {
    const pairs = sceneHelp[id]
    if (id === 'delirium') assert.equal(pairs[0]?.[0], 'Preview')
    else assert.ok(pairs.length >= 5, id)
    for (const [trigger, effect] of pairs) assert.ok(trigger.trim() && effect.trim(), id)
    // Triggers are React keys and must stay unique within a landscape.
    assert.equal(new Set(pairs.map(([trigger]) => trigger)).size, pairs.length, id)
  }
})

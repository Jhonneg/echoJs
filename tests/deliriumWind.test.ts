import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { Mesh } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

// Exercise the shipped model and loader together. Omitting custom attributes
// on export would otherwise silently leave the wind shader without weights.
test('both palms have anchored trunk rings and independently weighted fronds', async () => {
  const bytes = await readFile(new URL('../public/models/delirium/coast.glb', import.meta.url))
  const { scene } = await new GLTFLoader().parseAsync(new Uint8Array(bytes).buffer, '')
  const palms = scene.getObjectByName('Palms')
  assert.ok(palms instanceof Mesh)
  const wind = palms.geometry.getAttribute('_wind')
  assert.equal(wind.itemSize, 3)
  assert.equal(wind.count, palms.geometry.getAttribute('position').count)
  const groups = new Map<number, { roots: number, ends: number, tips: number }>()
  for (let i = 0; i < wind.count; i++) {
    const id = wind.getX(i), along = wind.getY(i), across = wind.getZ(i)
    assert.ok(Number.isInteger(id) && Math.abs(id) >= 1 && Math.abs(id) <= 23)
    assert.ok(along >= 0 && along <= 1 && across >= 0 && across <= 1)
    const counts = groups.get(id) ?? { roots: 0, ends: 0, tips: 0 }
    if (along === 0) counts.roots++
    if (along === 1) counts.ends++
    if (across === 1) counts.tips++
    groups.set(id, counts)
  }
  for (const tree of [1,-1]) {
    assert.equal(groups.get(tree)?.roots, 12)
    assert.equal(groups.get(tree)?.tips, 0)
    for (let i = 2; i <= 23; i++) {
      const frond = groups.get(tree * i)
      assert.ok(frond && frond.roots && frond.ends)
      assert.equal(frond.tips, 50)
    }
  }
})

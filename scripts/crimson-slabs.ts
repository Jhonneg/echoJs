// Writes the outlines and solid bodies of the slabs that can rise in Crimson Horizon's valley, for
// scripts/crimson-slabs.py to break up. The shapes come from the scene's own ground.
//   node scripts/crimson-slabs.ts <work folder>
//   for i in 0 1 2 3; do blender -b --factory-startup -P scripts/crimson-slabs.py -- <work folder> $i 4 & done; wait
//   blender -b --factory-startup -P scripts/crimson-slabs.py -- <work folder> join public/models/crimson-horizon
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { createCells, cutSlab, WHOLE } from '../src/scenes/crimson-horizon/ground.ts'

const folder = process.argv[2]
if (!folder) throw Error('usage: crimson-slabs.ts <work folder>')
const RINGS = 9, cells = createCells().flatMap((c, i) => {
  if (c.outer) return []
  const { position, index } = cutSlab(c, RINGS, WHOLE)
  return [{ i, x: c.x, z: c.z, radius: c.radius, thick: c.thick, rings: RINGS + 1, outline: c.outline.map(([x, z]) => [x - c.x, c.z - z]), position: Array.from(position, v => +v.toFixed(4)), index: Array.from(index) }]
})
await mkdir(folder, { recursive: true })
await writeFile(join(folder, 'cells.json'), JSON.stringify(cells))
console.log(cells.length, 'slabs')

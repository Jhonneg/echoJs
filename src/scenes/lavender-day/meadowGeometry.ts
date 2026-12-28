import { BufferAttribute, InstancedBufferGeometry, InstancedInterleavedBuffer, InterleavedBuffer, InterleavedBufferAttribute } from 'three'

/** Where meadow-slope.webp sits in the painting: left, bottom, width, height. It is a little wider than the frame, for parallax. */
export const SLOPE = [-.04, -.04, 1.08, 583 / 1260 * 1.08] as const
const kinds = ['lavender', 'grass', 'leaves', 'yarrow', 'oats'] as const

// See scripts/lavender-day-meadow.py. Each group is one shape and the plants that share it, in random order, so that drawing
// only the first of them thins the field evenly.
export function meadowPlants(data: ArrayBuffer) {
  const view = new DataView(data)
  const groups = view.getUint32(0, true)
  let at = 4
  const plants = Array.from({ length: groups }, () => {
    const [kind, count, vertices, indices, whole] = [0, 4, 8, 12, 16].map(offset => view.getUint32(at + offset, true))
    at += 20
    const geometry = new InstancedBufferGeometry()
    const place = new InstancedInterleavedBuffer(new Int16Array(data, at, count * 4), 4)
    at += count * 8
    const coat = new InstancedInterleavedBuffer(new Uint8Array(data, at, count * 8), 8)
    at += count * 8
    const shape = new InterleavedBuffer(new Int16Array(data, at, vertices * 4), 4)
    at += vertices * 8
    const paint = new InterleavedBuffer(new Uint8Array(data, at, vertices * 8), 8)
    at += vertices * 8
    geometry.setAttribute('place', new InterleavedBufferAttribute(place, 4, 0, true)) // root / 16 m, height / 2 m
    geometry.setAttribute('scale', new InterleavedBufferAttribute(coat, 4, 0, true)) // colour / 2, lean across
    geometry.setAttribute('lift', new InterleavedBufferAttribute(coat, 4, 4, true)) // colour, lean away
    geometry.setAttribute('position', new InterleavedBufferAttribute(shape, 3, 0, true))
    geometry.setAttribute('thin', new InterleavedBufferAttribute(shape, 1, 3, true))
    geometry.setAttribute('paint', new InterleavedBufferAttribute(paint, 3, 0, true))
    geometry.setAttribute('takes', new InterleavedBufferAttribute(paint, 4, 3, true)) // built light, note light, sheen, lavender
    geometry.setIndex(new BufferAttribute(new Uint16Array(data, at, indices), 1))
    at += Math.ceil(indices / 2) * 4
    geometry.instanceCount = count
    return { geometry, kind: kinds[kind], count, triangles: indices / 3, whole: whole === 1 }
  })
  if (at !== data.byteLength) throw Error('Unexpected Lavender Peaks meadow')
  return plants
}
export type MeadowPlants = ReturnType<typeof meadowPlants>

/** How many of a group's plants to draw. The large flowers in front always stay. */
export function plantsDrawn(plant: Pick<MeadowPlants[number], 'count' | 'whole'>, low: boolean) {
  return low && !plant.whole ? Math.ceil(plant.count * .48) : plant.count
}
export function thinMeadow(plants: MeadowPlants, low: boolean) {
  for (const plant of plants) plant.geometry.instanceCount = plantsDrawn(plant, low)
}

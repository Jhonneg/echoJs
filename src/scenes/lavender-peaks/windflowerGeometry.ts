import {
  BufferAttribute, BufferGeometry, InterleavedBuffer, InstancedBufferGeometry, InstancedInterleavedBuffer, InterleavedBufferAttribute,
} from 'three'

// Coordinates throughout this scene use the Blender camera at the origin,
// looking along +Y with Z up. The painter's frame is 16:9 at a 36 mm lens.
// Moon centre and radius in the Blender sky layer (radius in frame heights).
export const moonFrame = [.329, .757, .055] as const

export function windflowerFrame(aspect: number) {
  const width = Math.min(1, aspect * 9 / 16)
  const height = Math.min(1, 16 / 9 / aspect)
  // Centre narrow crops near the moon. Give wide crops more sky.
  const [moonX, moonY, radius] = moonFrame
  const centerY = Math.max(.5 + .19 * (1 - height), moonY + radius - .46 * height)
  return [2 / width, 2 / height, moonX + (.5 - moonX) * width, centerY] as const
}

export function rangeGeometry(data: ArrayBuffer) {
  const cols = 321, rows = 9, layers = 7
  if (data.byteLength !== cols * rows * layers * 12) throw Error('Unexpected Windflower Ridge terrain')
  const geometry = new BufferGeometry()
  const positions = new Float32Array(data.slice(0))
  // Per vertex, store the ridge index and distance down its face. Keep
  // mist attached to each slope even where neighbouring ranges overlap.
  const slope = new Float32Array(cols * rows * layers * 2)
  const triangles: number[] = []
  for (let layer = 0; layer < layers; layer++) {
    const start = layer * rows * cols
    for (let i = 0; i < rows * cols; i++) {
      slope[(start + i)*2] = layer
      slope[(start + i)*2+1] = Math.floor(i / cols) / (rows - 1)
    }
    // Pad the coarse crest so the finer baked silhouette is never clipped.
    for (let i = start; i < start + cols; i++) positions[i*3+2] += positions[i*3+1] * .012
    for (let row = 0; row < rows - 1; row++) {
      for (let col = 0; col < cols - 1; col++) {
        const a = start + row * cols + col
        triangles.push(a, a+1, a+cols, a+1, a+cols+1, a+cols)
      }
    }
  }
  geometry.setAttribute('position', new BufferAttribute(positions, 3))
  geometry.setAttribute('slope', new BufferAttribute(slope, 2))
  geometry.setIndex(triangles)
  return geometry
}

export const species = [
  { name: 'Grass', bend: 1.37, lag: 0 },
  { name: 'Oats', bend: 1.08, lag: .12 },
  { name: 'Lavender', bend: .79, lag: .32 },
  { name: 'Yarrow', bend: .89, lag: .22 },
  { name: 'Crowns', bend: .64, lag: .36 },
  { name: 'Drifts', bend: 1.08, lag: .19 },
] as const

// See scripts/lavender-export.py. Each species shares its head geometry.
// Only the root, stalk shape and paint vary per plant.
export function meadowGeometry(data: ArrayBuffer) {
  const words = new Uint32Array(data)
  let cursor = 0
  function floats(count: number) {
    const values = new Float32Array(data, cursor*4, count)
    cursor += count
    return values
  }
  const plants = species.map(({ name, bend, lag }) => {
    const count = words[cursor++], head = words[cursor++]
    const geometry = new InstancedBufferGeometry()
    const instances = new InstancedInterleavedBuffer(floats(count * 16), 16)
    geometry.setAttribute('root', new InterleavedBufferAttribute(instances, 3, 0))
    geometry.setAttribute('stalk', new InterleavedBufferAttribute(instances, 4, 3))
    geometry.setAttribute('baseTint', new InterleavedBufferAttribute(instances, 3, 7))
    geometry.setAttribute('tipTint', new InterleavedBufferAttribute(instances, 3, 10))
    geometry.setAttribute('headTint', new InterleavedBufferAttribute(instances, 3, 13))
    geometry.instanceCount = count

    const positions: number[] = [], colors: number[] = [], indices: number[] = []
    // Keep the original sixteen stalk indices for the exported triangles.
    for (let i = 0; i < 4; i++) {
      const j = 4*i, a = i/4, b = (i+1)/4
      positions.push(-1,0,a, 1,0,a, 1,0,b, -1,0,b)
      colors.push(-1,0,0, -1,0,0, -1,0,0, -1,0,0)
      indices.push(j,j+1,j+2, j,j+2,j+3)
    }
    if (head) {
      for (let i = 0; i < head; i++) {
        positions.push(...floats(3))
        colors.push(...floats(3))
      }
      const size = words[cursor++]
      for (let i = 0; i < size; i++) indices.push(words[cursor++])
    }
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3))
    geometry.setAttribute('petal', new BufferAttribute(new Float32Array(colors), 3))
    geometry.setIndex(indices)
    return { geometry, count, name, bend, lag }
  })
  const fireflies = new BufferGeometry()
  const points = new InterleavedBuffer(floats(words[cursor++] * 4), 4)
  fireflies.setAttribute('position', new InterleavedBufferAttribute(points, 3, 0))
  fireflies.setAttribute('radius', new InterleavedBufferAttribute(points, 1, 3))
  if (cursor !== words.length) throw Error('Unexpected Windflower Ridge meadow')
  return { plants, fireflies }
}

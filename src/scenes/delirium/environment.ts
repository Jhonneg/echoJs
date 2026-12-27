import { BufferAttribute, BufferGeometry, Data3DTexture, LinearFilter, RedFormat, RepeatWrapping } from 'three'

export const eyeHeight = 2.6
export const horizon = .655
export const beachSlope = .068
// Distance from the eye to the undisturbed waterline, straight ahead.
export const waterline = 11.6

// The Blender harbour and palm crowns are framed around the two outer thirds.
// Move the two groups closer to the centre of a narrow view, keeping their
// proportions and their feet on the same sea plane as their reflections.
export function framing(aspect: number) {
  const narrow = Math.max(0, Math.min(1, (1.78 - aspect) / 1.32))
  const fov = 48 + 9 * narrow
  const halfWidth = Math.tan(fov * Math.PI / 360) * aspect
  const cityScale = .245 - .115 * narrow
  const coastScale = 1 - .125 * narrow
  return {
    fov, cityScale, coastScale,
    cityX: -.60 * halfWidth * 265 - 319 * cityScale,
    coastX: .68 * halfWidth * 40 - 21.7 * coastScale,
  }
}

// Concentrate tessellation around the shore. All positions are in world
// units so camera changes never drag a wave or a sand grain along with them.
export function seaBed(low: boolean) {
  const cols = low ? 96 : 192, rows = low ? 88 : 156
  const positions = new Float32Array((cols + 1) * (rows + 1) * 3)
  const indices = new Uint16Array(cols * rows * 6)
  let i = 0, k = 0
  for (let row = 0; row <= rows; row++) {
    const t = row / rows
    const d = .4 + 26 * t + 337 * t ** 10
    for (let col = 0; col <= cols; col++, i++) {
      // Keep the wide outer edges while putting more samples in the bay.
      const u = col / cols * 2 - 1
      positions[3 * i] = u * (3 + 1.05 * d + u ** 2 * (8 + .75 * d))
      positions[3 * i + 2] = -d
      if (row && col) {
        indices[k++] = i - cols - 2
        indices[k++] = i - cols - 1
        indices[k++] = i
        indices[k++] = i - cols - 2
        indices[k++] = i
        indices[k++] = i - 1
      }
    }
  }
  const mesh = new BufferGeometry()
  mesh.setAttribute('position', new BufferAttribute(positions, 3))
  mesh.setIndex(new BufferAttribute(indices, 1))
  return mesh
}

// Repeatable volume noise. Trilinear sampling smooths the cloud density
// between cells, including across the edge of the texture.
export function cloudNoise() {
  const data = new Uint8Array(64 ** 3)
  let seed = 7829
  for (let i = 0; i < data.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    data[i] = seed >>> 24
  }
  const texture = new Data3DTexture(data, 64, 64, 64)
  texture.format = RedFormat
  texture.minFilter = texture.magFilter = LinearFilter
  texture.wrapS = texture.wrapT = texture.wrapR = RepeatWrapping
  texture.needsUpdate = true
  return texture
}

// Sampling velocities in noise cells per second, from broad clouds to fine
// wisps. The negative Y component compensates for the bank's slant. Different
// Z speeds bring new detail through the volume as it travels to the left.
const cloudVelocity = [
  .038, -.012,  .004,
  .092, -.029, -.009,
  .221, -.068,  .031,
  .514, -.166, -.092,
]

export function writeCloudDrift(offsets: Float32Array, time: number) {
  // Wrap in double precision before the GPU upload. The 64-cell texture
  // repeats in all three directions, so each component can wrap separately.
  for (let i = 0; i < cloudVelocity.length; i++) {
    offsets[i] = (cloudVelocity[i] * time / 64) % 1
  }
}

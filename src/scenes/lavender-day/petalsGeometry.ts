import { BufferAttribute, BufferGeometry, DataTexture, FloatType, InstancedBufferGeometry, InstancedInterleavedBuffer, InterleavedBufferAttribute, NearestFilter, RGBAFormat } from 'three'
import { courseTable, createPetals, SAMPLES, STRIDE } from './petalsPath'

export function createCourse() {
  const texture = new DataTexture(courseTable(), SAMPLES, 3, RGBAFormat, FloatType)
  texture.minFilter = texture.magFilter = NearestFilter
  texture.needsUpdate = true
  return texture
}

export function createPetalMesh(count: number) {
  const geometry = new InstancedBufferGeometry()
  // Two triangles. The fragment shader draws the petal on them, with a soft edge that doesn't sparkle when it is small.
  geometry.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]), 3))
  geometry.setIndex([0, 1, 2, 2, 1, 3])
  const buffer = new InstancedInterleavedBuffer(createPetals(count), STRIDE, 1)
  for (const [i, name] of ['rest', 'going', 'way', 'fall', 'luck', 'form'].entries()) geometry.setAttribute(name, new InterleavedBufferAttribute(buffer, 4, i * 4))
  geometry.instanceCount = count
  return geometry
}

function grid(across: number, up: number, layers: number, point: (x: number, y: number, layer: number) => [number, number, number]) {
  const places: number[] = [], index: number[] = []
  for (let layer = 0; layer < layers; layer++) {
    const start = places.length / 3
    for (let i = 0; i <= across; i++) for (let j = 0; j <= up; j++) places.push(...point(i / across, j / up, layer))
    for (let i = 0; i < across; i++) for (let j = 0; j < up; j++) { const a = start + i * (up + 1) + j, b = a + up + 1; index.push(a, b, a + 1, a + 1, b, b + 1) }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(places), 3))
  geometry.setIndex(index)
  return geometry
}
/** Two layers of cloth, the one behind first. Rows are closer together at the hem. */
export const createCurtainMesh = (across: number, up: number) => grid(across, up, 2, (x, y, layer) => [.49 + .51 * x, y ** 1.4, 1 - layer])
export const createRiverMesh = () => grid(150, 6, 1, (x, y) => [.61 * x, 2 * y - 1, 0])

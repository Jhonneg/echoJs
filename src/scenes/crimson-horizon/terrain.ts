import { gradientNoise, ridgedMultifractal } from './noise.ts'

export const CHUNK_LENGTH = 48
export const CHUNK_WIDTH = 128
const FLOOR_COLUMNS = 8
const FLOOR_HALF_WIDTH = 6
const BANK_COLUMNS = 35
const INNER_RANGE = 20
export const CHUNK_COLUMNS = 2 * (FLOOR_COLUMNS + 2 * BANK_COLUMNS)
export const CHUNK_ROWS = 64
const ROW_STEP = CHUNK_LENGTH / CHUNK_ROWS

// Square 0.75 m cells on the carved floor. Keep the bank positions and
// triangle diagonals unchanged, including the shared edge at x = ±6.
function columnX(column: number) {
  const offset = column - CHUNK_COLUMNS / 2
  const distance = Math.abs(offset)
  if (distance <= FLOOR_COLUMNS) return offset * FLOOR_HALF_WIDTH / FLOOR_COLUMNS
  const t = (distance - FLOOR_COLUMNS) / BANK_COLUMNS
  const span = INNER_RANGE - FLOOR_HALF_WIDTH
  const extra = CHUNK_WIDTH / 2 - INNER_RANGE - span
  return Math.sign(offset) * (FLOOR_HALF_WIDTH + span * t + extra * Math.max(0, t - 1) ** 2)
}
// Fold frequency across (x) and along (z) the valley, and how sharp each fold's crest is.
export const FOLD_FREQUENCY = { x: 0.12, z: 0.014 }
export const FOLD_SHARPNESS = 3
const smoothstep = (low: number, high: number, value: number) => {
  const t = Math.max(0, Math.min(1, (value - low) / (high - low)))
  return t * t * (3 - 2 * t)
}

// Unbounded logical coordinates; no chunk-local caps, folds or valley closure.
export function sampleTerrain(x: number, z: number) {
  const center = gradientNoise(z * 0.018, 8.3, 71) * 0.8
  const halfWidth = 4.8 + gradientNoise(z * 0.022, 3.1, 97) * 0.6
  const distance = Math.abs(x - center)
  const bank = smoothstep(halfWidth, halfWidth + 7.5, distance)
  const seed = x < center ? 3157 : 9283
  const wx = x + gradientNoise(x * 0.025, z * 0.025, seed + 11) * 2.2
  const wz = z + gradientNoise(x * 0.023 + 8, z * 0.023, seed + 29) * 3
  const ridge = ridgedMultifractal(wx * 0.045 + wz * 0.012 + 2.73, wz * 0.055 - wx * 0.009 + 7.19, seed)
  const depthVariation = 0.78 + 0.22 * gradientNoise(z * 0.025, x < center ? 1.7 : 9.3, seed + 37)
  const outerFalloff = 1 - smoothstep(24, 36, distance) * 0.35
  const mountains = bank * (1.3 + ridge.height * 8.5) * depthVariation * outerFalloff
  // Foreground pass: broad, rounded folds stretched along the valley, so their crests sweep in long
  // curves toward the sun (leading lines). Same 0.7 m maximum: the quiet valley stays under 1 m.
  const fold = gradientNoise(x * FOLD_FREQUENCY.x + 4.7, z * FOLD_FREQUENCY.z + 8.9, 101)
  const floor = 0.12 + gradientNoise(x * 0.055, z * 0.04, 41) * 0.16
    + Math.pow(1 - Math.abs(fold), FOLD_SHARPNESS) * 0.7
  const selection = smoothstep(-0.1, 0.35, gradientNoise(wx * 0.065 + 15, wz * 0.04 + 21, seed + 53))
  return { height: floor + mountains, primary: ridge.primary, secondary: ridge.secondary, bank, selection, fold }
}
export function terrainHeight(x: number, z: number) { return sampleTerrain(x, z).height }

export function sampleNormal(x: number, z: number): [number, number, number] {
  const epsilon = 0.3
  const dx = -(terrainHeight(x + epsilon, z) - terrainHeight(x - epsilon, z)) / (2 * epsilon)
  const dz = -(terrainHeight(x, z + epsilon) - terrainHeight(x, z - epsilon)) / (2 * epsilon)
  const length = Math.hypot(dx, 1, dz)
  return [dx / length, 1 / length, dz / length]
}

export function createTerrainChunk(index: number) {
  // Two extra rows at each end provide the same neighbours for the height
  // filter and its central differences on both sides of a chunk boundary.
  const stride = CHUNK_COLUMNS + 1
  const xs = Array.from({ length: stride }, (_, column) => columnX(column))
  const samples: ReturnType<typeof sampleTerrain>[] = []
  for (let row = -2; row <= CHUNK_ROWS + 2; row++) {
    const z = -index * CHUNK_LENGTH - row * ROW_STEP
    for (const x of xs) samples.push(sampleTerrain(x, z))
  }
  const heights = samples.map(sample => sample.height)
  const across = (j: number) => samples[j - 1].height + 2 * samples[j].height + samples[j + 1].height
  for (let row = -1; row <= CHUNK_ROWS + 1; row++) {
    for (let column = 1; column < CHUNK_COLUMNS; column++) {
      if (Math.abs(xs[column]) <= FLOOR_HALF_WIDTH) continue
      const i = (row + 2) * stride + column
      // A 1:2:1 filter along each axis rounds isolated spikes without
      // moving the signed ridge fields used for the musical contours.
      const rounded = (across(i - stride) + 2 * across(i) + across(i + stride)) / 16
      heights[i] += (rounded - heights[i]) * .72 * smoothstep(0, .35, samples[i].bank)
    }
  }
  const vertices: { position: number[], normal: number[], feature: number[], fold: number }[] = []
  for (let row = 0; row <= CHUNK_ROWS; row++) {
    for (let column = 0; column <= CHUNK_COLUMNS; column++) {
      const x = xs[column], localZ = -row * ROW_STEP
      const i = (row + 2) * stride + column
      const sample = samples[i]
      let normal: number[]
      if (Math.abs(x) <= FLOOR_HALF_WIDTH || column === 0 || column === CHUNK_COLUMNS) {
        normal = sampleNormal(x, -index * CHUNK_LENGTH + localZ)
      } else {
        const dx = (heights[i - 1] - heights[i + 1]) / (xs[column + 1] - xs[column - 1])
        const dz = (heights[i + stride] - heights[i - stride]) / (2 * ROW_STEP)
        const length = Math.hypot(dx, 1, dz)
        normal = [dx / length, 1 / length, dz / length]
      }
      vertices.push({ position: [x, heights[i], localZ], normal,
        feature: [sample.primary, sample.secondary, sample.bank, sample.selection], fold: sample.fold })
    }
  }
  const positions: number[] = [], normals: number[] = [], features: number[] = [], folds: number[] = []
  for (let row = 0; row < CHUNK_ROWS; row++) {
    for (let column = 0; column < CHUNK_COLUMNS; column++) {
      const a = row * (CHUNK_COLUMNS + 1) + column, b = a + 1, c = a + CHUNK_COLUMNS + 1, d = c + 1
      const triangles = (row + column) % 2 ? [a, b, d, a, d, c] : [a, b, c, b, d, c]
      for (const vertexIndex of triangles) {
        const vertex = vertices[vertexIndex]
        positions.push(...vertex.position)
        normals.push(...vertex.normal)
        features.push(...vertex.feature)
        folds.push(vertex.fold)
      }
    }
  }
  // No longitudinal end walls: adjacent chunks form one continuous surface.
  return { positions: new Float32Array(positions), normals: new Float32Array(normals),
    features: new Float32Array(features), folds: new Float32Array(folds) }
}
export type TerrainData = ReturnType<typeof createTerrainChunk>

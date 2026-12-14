import { LOOP } from './drive.ts'

// Two curved ribbons, two crossing blades and a low ridge of shaded turf.
// Each ribbon twists from its buried root to a narrow fold below the tip.
export const blades = new Float32Array([
  -0.105, -0.06, 0.012,  0.012, -0.06, -0.045,  -0.042, 0.54, 0.018,
  -0.105, -0.06, 0.012,  -0.042, 0.54, 0.018,  -0.115, 0.54, 0.016,
  -0.115, 0.54, 0.016,  -0.042, 0.54, 0.018,  -0.22, 0.85, 0.12,

  0.008, -0.06, 0.018,  0.10, -0.06, 0.102,  0.116, 0.62, 0.082,
  0.008, -0.06, 0.018,  0.116, 0.62, 0.082,  0.055, 0.62, 0.098,
  0.055, 0.62, 0.098,  0.116, 0.62, 0.082,  0.16, 1, 0.008,

  -0.082, -0.05, 0.068,  0.035, -0.05, 0.126,  0.005, 0.65, 0.25,
  0.125, -0.05, -0.048,  0.024, -0.05, -0.126,  0.17, 0.74, -0.205,

  -0.19, -0.02, 0,  0, 0.21, 0,  0.018, -0.02, 0.18,
  0.018, -0.02, 0.18,  0, 0.21, 0,  0.19, -0.02, -0.08,
])

export const meadowPeriod = LOOP / 50

// Interleave both sides so Low can use a stable subset of the field.
export function meadow(low: boolean) {
  let seed = 83
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const count = low ? 3760 : 7000
  const tufts = new Float32Array(count * 2 * 4)
  let i = 0
  for (let pair = 0; pair < count; pair++) {
    for (const side of [-1, 1]) {
      const along = rand() * meadowPeriod
      const edge = rand() ** 2.1 * 26
      const x = side * (4.86 + edge) - 1.9
      // Neighbouring stems share broad swathes of high and low growth.
      const phase = along * (2 * Math.PI / meadowPeriod)
      const patch = Math.sin(phase * 7 + x * 0.67) * Math.sin(phase * 3 - x * 0.9)
      const height = (0.48 + 0.54 * rand() ** 2 + 0.22 * patch) * (0.42 + 0.58 * Math.min(1, edge / 1.45))
      tufts[i++] = x
      tufts[i++] = along
      tufts[i++] = height
      tufts[i++] = rand()
    }
  }
  return tufts
}

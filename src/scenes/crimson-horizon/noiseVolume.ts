import { random } from './ground.ts'
// Soft random values in a cube that repeats, looked up by the rock instead of being worked out for
// every pixel. The cube is CELLS wide; `slopes` holds one octave (red, green and blue its slope,
// alpha its value) and `rough` three octaves added together.
export const VOLUME = 64, CELLS = 16
const curve = (t: number) => t * t * (3 - 2 * t), steep = (t: number) => 6 * t * (1 - t)
function lattice(size: number, seed: number) {
  const r = random(seed), v = Float32Array.from({ length: size ** 3 }, r), wrap = (i: number) => ((i % size) + size) % size
  /** Value and slope at a point in cells. */
  return (x: number, y: number, z: number, out: Float64Array) => {
    const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), tx = x - ix, ty = y - iy, tz = z - iz, sx = curve(tx), sy = curve(ty), sz = curve(tz)
    const at = (a: number, b: number, c: number) => v[(wrap(iz + c) * size + wrap(iy + b)) * size + wrap(ix + a)]
    const line = (b: number, c: number) => { const p = at(0, b, c), q = at(1, b, c); return [p + (q - p) * sx, q - p] }
    const [a, da] = line(0, 0), [b, db] = line(1, 0), [c, dc] = line(0, 1), [d, dd] = line(1, 1)
    const low = a + (b - a) * sy, high = c + (d - c) * sy
    out[0] = (da + (db - da) * sy + (dc + (dd - dc) * sy - da - (db - da) * sy) * sz) * steep(tx)
    out[1] = ((b - a) + (d - c - b + a) * sz) * steep(ty)
    out[2] = (high - low) * steep(tz)
    out[3] = low + (high - low) * sz
  }
}
export interface Volume { slopes: Uint8Array<ArrayBuffer>, rough: Uint8Array<ArrayBuffer> }
/** A slope of 0 is stored as a half; multiply what is read, less a half, by this. */
export const SLOPE_RANGE = 3.2
export function createVolume(): Volume {
  const n = VOLUME ** 3, slopes = new Uint8Array(n * 4), rough = new Uint8Array(n), one = lattice(CELLS, 11), two = lattice(CELLS * 2, 12), three = lattice(CELLS * 4, 13), out = new Float64Array(4), step = CELLS / VOLUME
  for (let i = 0; i < n; i++) {
    const x = i % VOLUME * step, y = Math.floor(i / VOLUME) % VOLUME * step, z = Math.floor(i / VOLUME ** 2) * step
    one(x, y, z, out)
    let sum = .53 * out[3]
    for (let k = 0; k < 3; k++) slopes[i * 4 + k] = Math.round(Math.min(1, Math.max(0, out[k] / SLOPE_RANGE + .5)) * 255)
    slopes[i * 4 + 3] = Math.round(out[3] * 255)
    two(x * 2, y * 2, z * 2, out); sum += .28 * out[3]
    three(x * 4 + .5, y * 4 + .5, z * 4 + .5, out); sum += .19 * out[3]
    rough[i] = Math.round(sum * 255)
  }
  return { slopes, rough }
}

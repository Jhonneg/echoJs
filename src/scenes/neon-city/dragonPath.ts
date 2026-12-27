// The dragon's route: out along its coil in the sign, once through the city, and back into the coil.
import { Vector3 } from 'three'

export const SIGN = { across: 41, up: 53, away: 157.1, size: .54 }
/** Its size in the open, against .54 in the sign. */
export const OPEN_SIZE = .86
// Metres across, away from the roof, and up. Past BIDU, behind the person, past LAIN, round the tower.
const ROUTE = [
  [35.5, 153, 54], [27, 142, 53], [14, 124, 48], [-3, 106, 40], [-20, 90, 29], [-30, 77, 19], [-26, 65, 13], [-10, 59, 11.5], [9, 59, 13.5], [27, 65, 19.5], [42, 77, 30], [52, 92, 46],
  [61, 113, 67], [68, 137, 88], [71, 164, 98], [66, 192, 103], [48, 211, 106], [27, 211, 104], [9, 196, 98], [3, 175, 90], [6, 157, 80], [12, 149, 68], [20, 149, 56], [27, 153.5, 48],
]
export const PATH_STEPS = 2048
const smooth = (from: number, to: number, v: number) => { const k = Math.min(1, Math.max(0, (v - from) / (to - from))); return k * k * (3 - 2 * k) }

/** A smooth curve through the points, `per` steps between each pair. */
function curve(points: Vector3[], per: number) {
  const past = (a: Vector3, b: Vector3) => a.clone().multiplyScalar(2).sub(b), all = [past(points[0], points[1]), ...points, past(points.at(-1)!, points.at(-2)!)], out: Vector3[] = []
  for (let i = 1; i < all.length - 2; i++) for (let j = 0; j < per; j++) {
    const t = j / per, [a, b, c, d] = all.slice(i - 1, i + 3)
    out.push(new Vector3().addScaledVector(a, (-t + 2 * t * t - t ** 3) / 2).addScaledVector(b, (2 - 5 * t * t + 3 * t ** 3) / 2).addScaledVector(c, (t + 4 * t * t - 3 * t ** 3) / 2).addScaledVector(d, (t ** 3 - t * t) / 2))
  }
  return [...out, points.at(-1)!]
}

/**
 * Samples the route evenly. `coil` is the sleeping dragon's spine from the model file, nose first. `data` holds
 * two rows of four numbers for the shader: place and size, then the way its back faces and how deep the body is.
 */
export function createPath(coil: readonly (readonly number[])[]) {
  const asleep = coil.map(([x, y]) => new Vector3(SIGN.across + (x - SIGN.across) * SIGN.size, SIGN.up + (y - 41) * SIGN.size, -SIGN.away)), inward = [...asleep].reverse()
  // It lies with its tail at the start, leaves nose first, and comes in along the same coil from the tail end.
  const rough = [...inward, ...curve([asleep[0], ...ROUTE.map(([x, away, up]) => new Vector3(x, up, -away)), inward[0]], 24).slice(1), ...inward.slice(1)]
  const at = [0]
  for (let i = 1; i < rough.length; i++) at.push(at[i - 1] + rough[i].distanceTo(rough[i - 1]))
  const total = at.at(-1)!, coiled = at[inward.length - 1], step = total / (PATH_STEPS - 1), points: Vector3[] = []
  for (let i = 0, j = 0; i < PATH_STEPS; i++) {
    const d = Math.min(total, i * step)
    while (j < at.length - 2 && at[j + 1] < d) j++
    points.push(rough[j].clone().lerp(rough[j + 1], (d - at[j]) / Math.max(1e-6, at[j + 1] - at[j])))
  }
  // Round the corners where the coil meets the open route.
  for (let pass = 0; pass < 40; pass++) for (let i = 1; i < PATH_STEPS - 1; i++) {
    const corner = Math.min(Math.abs(i * step - coiled), Math.abs(total - i * step - coiled)), k = smooth(16, 4, corner)
    if (k > 0) points[i].lerp(points[i - 1].clone().add(points[i + 1]).multiplyScalar(.5), k)
  }
  const pick = <T,>(all: T[], i: number) => all[Math.min(PATH_STEPS - 1, Math.max(0, i))]
  const ahead = points.map((_, i) => pick(points, i + 1).clone().sub(pick(points, i - 1)).normalize())
  const open = points.map((_, i) => smooth(coiled - 2, coiled + 26, i * step) * smooth(coiled - 2, coiled + 26, total - i * step)) // 0 in the sign, 1 in flight
  // In the sign its back follows the coil's outer edge; in flight it faces up and leans into the turns.
  let backs = points.map((_, i) => {
    const up = new Vector3(0, 1, 0).addScaledVector(pick(ahead, i + 12).clone().sub(pick(ahead, i - 12)), 1.1)
    return new Vector3(0, 0, -1).cross(ahead[i]).multiplyScalar(1 - open[i]).addScaledVector(up, open[i] + 1e-3)
  })
  for (let pass = 0; pass < 60; pass++) backs = backs.map((b, i) => open[i] > .01 ? b.clone().add(pick(backs, i - 1)).add(pick(backs, i + 1)).divideScalar(3) : b)
  const data = new Float32Array(PATH_STEPS * 8)
  points.forEach((p, i) => {
    const back = backs[i].addScaledVector(ahead[i], -backs[i].dot(ahead[i])).normalize()
    data.set([p.x, p.y, p.z, SIGN.size + (OPEN_SIZE - SIGN.size) * open[i]], i * 4)
    data.set([back.x, back.y, back.z, .3 + .7 * open[i]], (PATH_STEPS + i) * 4)
  })
  return { data, total, coiled, open, points, at: (metres: number) => pick(points, Math.round(metres / step)) }
}

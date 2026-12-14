import { bendCycles, LOOP, roadTurn } from './drive.ts'
import type { Facets } from './shapes.ts'

// Three boards on the outside of each bend, pointing back toward the inside.
export function addBendSigns(g: Facets) {
  const interval = LOOP / (2 * bendCycles)
  for (let i = 0; i < 2 * bendCycles; i++) {
    const start = i * interval
    const side = Math.sign(roadTurn(start))
    const x = side * 5.36 - 1.9
    for (const offset of [26, 56, 86]) {
      g.anchor = start + offset
      g.box(x, 0.82, 0, 0.085, 1.7, 0.085, 0x492536, 0xffbf78, 0x30192c)
      g.box(x, 1.68, 0.07, 0.84, 1.02, 0.065, 0x25182b, 0xffbc67, 0x582836)
      g.quad(0xffad39, [x - 0.38, 1.21, 0.11], [x + 0.38, 1.21, 0.11],
        [x + 0.38, 2.15, 0.11], [x - 0.38, 2.15, 0.11])
      for (const half of [-1, 1]) {
        const y = 1.68 + half * 0.42
        g.quad(0x30192b, [x - side * 0.31, 1.68, 0.12], [x - side * 0.03, 1.68, 0.12],
          [x + side * 0.32, y, 0.12], [x + side * 0.04, y, 0.12])
      }
    }
  }
}

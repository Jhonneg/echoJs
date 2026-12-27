import type { GraphicsQuality } from '../../engine/quality.ts'

// Light rain over the roof. Each streak has its own depth; near ones are few, long and faint.
export const RAIN_COUNT: Record<GraphicsQuality, number> = { low: 700, standard: 1500, high: 2200 }
export const RAIN_DEPTH = { near: 4, far: 60 } as const

/** Four numbers per streak: sideways place (-1 to 1), start of its fall (0 to 1), metres away, and brightness. The same every time. */
export function rainStreaks(count: number, seed = 4) {
  let s = seed >>> 0
  const random = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296 }
  const streaks = new Float32Array(Math.max(0, Math.floor(count)) * 4)
  for (let i = 0; i < streaks.length; i += 4) {
    streaks[i] = random() * 2 - 1
    streaks[i + 1] = random()
    streaks[i + 2] = RAIN_DEPTH.near * (RAIN_DEPTH.far / RAIN_DEPTH.near) ** random()
    streaks[i + 3] = .4 + .6 * random()
  }
  return streaks
}

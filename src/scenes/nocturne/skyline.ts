// Heights and distances in metres. All three substations stand beyond the
// street fog. Each z marks the front face. Bridges meet it at the inner edge.
export const CITY_VIEW = { pitch: 0.261, fov: 66, far: 360 }
export const SUBSTATIONS = [
  { x: -53, z: -118, roof: 111, width: 36, neon: '#ff457b' },
  { x: -2, z: -140, roof: 138, width: 37, neon: '#56ebff' },
  { x: 49, z: -104, roof: 134, width: 33, neon: '#cb86ff' },
] as const
export const LINK_HEIGHTS = [89, 94] as const

// Narrow screens have less room between the edges of the frame. Pull the
// outer facades inward, leaving tower heights and the street perspective intact.
export function cityWidth(aspect: number) {
  return Math.max(0.68, Math.min(1, aspect / 0.72))
}

// Smaller blocks at the base and distant silhouettes through the two gaps.
export type SkylineTower = { x: number, z: number, width: number, depth: number, height: number }
export const SKYLINE_TOWERS: readonly SkylineTower[] = [
  { x: -23, z: -70, width: 9, depth: 9, height: 36 },
  { x: -12, z: -86, width: 7, depth: 5, height: 43 },
  { x: -3, z: -66, width: 6, depth: 6, height: 28 },
  { x: 5, z: -89, width: 10, depth: 9, height: 39 },
  { x: 14, z: -74, width: 6, depth: 6, height: 37 },
  { x: 26, z: -83, width: 13, depth: 7, height: 49 },
  { x: -44, z: -197, width: 11, depth: 12, height: 131 },
  { x: -33, z: -225, width: 13, depth: 9, height: 157 },
  { x: 22, z: -184, width: 14, depth: 10, height: 118 },
  { x: 41, z: -226, width: 15, depth: 12, height: 167 },
]
export const SKYLINE = {
  towerColor: '#18243f',
  // A window is a floor-to-floor cell; only the lit ones are drawn.
  window: { width: 0.76, height: 1, column: 1.6, floor: 2.6, firstFloor: 4, roofGap: 1.2 },
  litShare: 0.18,
  // Dim tints for lit windows: cool white, warm sodium, and a little of the scene's cyan.
  tints: ['#7995b6', '#ba845e', '#4789bf'],
  // A faint glow behind the towers, brightest just above the skyline and fading upward.
  glow: { z: -249, width: 528, height: 287, centerY: 176, brightestY: 191, color: '#71368a', strength: 1.35 },
} as const

// Same windows every time: a small integer hash of tower, column and floor.
export function skylineHash(a: number, b: number, c: number) {
  let h = Math.imul(a + 1, 73856093) ^ Math.imul(b + 1, 19349663) ^ Math.imul(c + 1, 83492791)
  h = Math.imul(h ^ (h >>> 13), 0x5bd1e995)
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296
}
export type SkylineWindow = { x: number, y: number, z: number, tint: number }
export function skylineWindowCells(tower: SkylineTower) {
  const w = SKYLINE.window
  return {
    columns: Math.max(0, Math.floor((tower.width - 0.6) / w.column)),
    floors: Math.max(0, Math.floor((tower.height - w.roofGap - w.firstFloor) / w.floor)),
  }
}
export function skylineWindows(towers: readonly SkylineTower[] = SKYLINE_TOWERS) {
  const w = SKYLINE.window, lit: SkylineWindow[] = []
  let cells = 0
  towers.forEach((tower, t) => {
    const { columns, floors } = skylineWindowCells(tower)
    const left = tower.x - (columns - 1) * w.column / 2
    for (let c = 0; c < columns; c++) for (let f = 0; f < floors; f++) {
      cells++
      const r = skylineHash(t, c, f)
      if (r >= SKYLINE.litShare) continue
      // Just in front of the tower's face, so the window never fights its depth.
      lit.push({ x: left + c * w.column, y: w.firstFloor + f * w.floor + w.height / 2, z: tower.z + tower.depth / 2 + 0.03,
        tint: Math.floor(r / SKYLINE.litShare * SKYLINE.tints.length) })
    }
  })
  return { lit, cells }
}

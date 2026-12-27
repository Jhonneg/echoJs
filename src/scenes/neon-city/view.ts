// Where we stand on the roof. The approved frame is 16:9; narrow screens turn towards the dragon's
// tower and open the lens, and the umbrella figure keeps its place beside the view's centre.
const degrees = 180 / Math.PI, radians = Math.PI / 180
const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const mix = (a: number, b: number, k: number) => a + (b - a) * k

export const EYE_HEIGHT = 3.6
const WIDE = { yaw: 0, pitch: 8, fov: 2 * Math.atan(18 / 21 * 9 / 16) * degrees }
const TALL = { yaw: 10.5, pitch: 13, fov: 74 }
const FIGURE = { distance: 22.3, aside: -5.07 } // at the railing, against the lights and clear of the menu
const MAX_ACROSS = 98 // degrees: a very wide window crops height instead of stretching the edges

/** Camera angles in degrees (yaw to the right, pitch up, vertical field of view) and the figure's place, for a window shape. */
export function viewFor(aspect: number) {
  const shape = Number.isFinite(aspect) && aspect > 0 ? aspect : 16 / 9
  const k = clamp01((1.5 - shape) / (1.5 - .5)), tall = k * k * (3 - 2 * k)
  const yaw = mix(WIDE.yaw, TALL.yaw, tall), pitch = mix(WIDE.pitch, TALL.pitch, tall)
  const cap = 2 * Math.atan(Math.tan(MAX_ACROSS / 2 * radians) / shape) * degrees
  return { yaw, pitch, fov: Math.min(cap, mix(WIDE.fov, TALL.fov, tall)), figureX: FIGURE.distance * Math.tan((yaw + FIGURE.aside) * radians), figureZ: -FIGURE.distance }
}

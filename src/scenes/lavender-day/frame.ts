import { Vector2, Vector4 } from 'three'

// Coordinates throughout this scene use the Blender camera at the origin, looking along +Y with Z up,
// through a 36 mm lens in a 16:9 frame. A point is painted at u = .5 + x/y, v = .5 + z/y * 16/9, v upwards.
// The layout, in the same units, is docs/evidence/lavender-peaks/sunlit-pass/source/layout.py.
export const SUN = [.175, .665, .06] as const // centre, radius in frame heights
/** Drawing order. Depth decides between the mountain, the petals and the flowers. */
export const ORDER = { sky: 0, curtain: 1, mountain: 2, sea: 3, beams: 4, river: 5, meadow: 6, plants: 7, petals: 8 } as const
export const KICKS = 6, NOTES = 10
/** An age of -1 means it isn't happening. */
export const NEVER = -1

// Zoom and centre of the visible part of the painting. Narrow windows keep the mountain and the climbing petals.
export function dayFrame(aspect: number) {
  const width = Math.min(1, aspect * 9 / 16), height = Math.min(1, 16 / 9 / aspect), anchor = .7
  return [2 / width, 2 / height, anchor + (.5 - anchor) * width, .5 + .1 * (1 - height)] as const
}

export function createDayUniforms() {
  return {
    /** Zoom (xy) and centre (zw) of the visible part of the painting. */
    frame: { value: new Vector4(2, 2, .5, .5) },
    /** Pointer parallax, about -1 to 1. */
    look: { value: new Vector2() },
    /** Device pixels per frame height / 1080. */
    pixels: { value: 1 },
    /** x: wind seconds, wrapping at 400π, so use angular speeds that are multiples of .005. y: cloud drift, 0-1, wrapping; crossfade
     *  two currents half a turn apart. z: seconds since the scene opened, for slow drifts that never wrap within a session. */
    clock: { value: new Vector4() },
    /** What keeps moving between the big moments. x: petals on the wind, 0-1. y: seconds the sea of clouds has travelled, faster in
     *  louder music. z: how lively the wind over the slope is, 0-1. All 0 with reduced motion. */
    air: { value: new Vector4() },
    /** x: light climbing the mountain during a build. y: how far the curtain colours the scene. z: soft kick pulse.
     *  w: the song's slow intensity. All 0-1. */
    light: { value: new Vector4() },
    /** x: seconds since the drop. y: strength of the wind after it, 0-1. z: stems leaning back just before it, 0-1.
     *  w: seconds since a smaller drop, which brings only a gust and a few petals. */
    gust: { value: new Vector4(NEVER, 0, 0, NEVER) },
    /** x: seconds since the petals tore loose. y: seconds since the curtain began to come down. z: petals hovering over the flowers
     *  during a build, 0-1. w: strength of the drop, 0-1. */
    petals: { value: new Vector4(NEVER, NEVER, 0, 0) },
    /** Per kick: age in seconds, strength 0-1. A wave of wind crosses the slope from the near right to the far left. */
    kicks: { value: Array.from({ length: KICKS }, () => new Vector2(NEVER, 0)) },
    /** Per melody note: age in seconds, loudness 0-1, place across the picture 0-1, pitch 0-1 (higher notes light clouds farther away). */
    notes: { value: Array.from({ length: NOTES }, () => new Vector4(NEVER, 0, 0, 0)) },
  }
}
export type DayUniforms = ReturnType<typeof createDayUniforms>

export function fitDay(uniforms: DayUniforms, width: number, height: number, dpr: number) {
  uniforms.frame.value.set(...dayFrame(width / height))
  uniforms.pixels.value = height * dpr / 1080
}

/** Shared by every vertex shader: places a point of the painting, or a point in space, on screen. */
export const projection = `
uniform vec4 frame;
uniform vec2 look;
vec2 projectPoint(vec3 p){ return .5 + vec2(p.x, p.z*(16./9.))/p.y; }
// At five metres a unit of look moves the view by .8% across and .5% up. Cropped windows don't exaggerate it.
vec2 parallax(float depth){ return look*vec2(.016,.010)*(5./depth)/frame.xy; }
// depth in metres. Works for flat layers and for real points alike.
vec4 clipPoint(vec2 point, float depth){ return vec4((point+parallax(depth)-frame.zw)*frame.xy, 1.-2./depth, 1.); }
`

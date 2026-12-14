// Crimson's constellations: four small original figures drawn in the sky shader. Points are sky
// directions as (x, y) of the unit view ray, the same plane the sky's star grid uses. They sit
// above the ridges (y ≥ 0.18; side ridges reach about 0.14) and clear of the sun (centred near
// (0, 0.03) with a radius of about 0.105). At a song peak the lines draw from star to star in
// order; at rest only the stars show, as faint as the others.
type Figure = { stars: [number, number][]; lines: [number, number][] }

export const CONSTELLATIONS: Figure[] = [
  // Kite with a tail, left of the valley.
  { stars: [[-0.47, 0.19], [-0.41, 0.235], [-0.345, 0.215], [-0.3, 0.26], [-0.36, 0.285]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 1]] },
  // Long chain above the left of the sun; partly in view on portrait screens.
  { stars: [[-0.17, 0.27], [-0.11, 0.235], [-0.05, 0.25], [0.03, 0.23]],
    lines: [[0, 1], [1, 2], [2, 3]] },
  // Triangle with a tail, above the right of the sun.
  { stars: [[0.08, 0.3], [0.13, 0.27], [0.19, 0.295], [0.16, 0.215]],
    lines: [[0, 1], [1, 2], [2, 0], [1, 3]] },
  // A W over the right-hand ranges.
  { stars: [[0.3, 0.21], [0.35, 0.25], [0.4, 0.225], [0.46, 0.265], [0.52, 0.235]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4]] },
]

/**
 * Packs the figures for the sky shader: star points (vec2), line ends (vec4: from, to) and each
 * line's drawing window within the shared progress 0..1 (vec2: start, end), in figure order.
 */
export function packConstellations(figures: Figure[] = CONSTELLATIONS) {
  const stars = figures.flatMap(figure => figure.stars.flat())
  const lines = figures.flatMap(figure => figure.lines.flatMap(([a, b]) => [...figure.stars[a], ...figure.stars[b]]))
  const windows = figures.flatMap(figure => figure.lines.flatMap((_, k) => [k / figure.lines.length, (k + 1) / figure.lines.length]))
  return {
    stars: new Float32Array(stars), lines: new Float32Array(lines), windows: new Float32Array(windows),
    starCount: stars.length / 2, lineCount: lines.length / 4,
  }
}

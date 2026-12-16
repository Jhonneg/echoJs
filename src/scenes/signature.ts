// The owner's hand-written "jonee" signature with an underline flourish, shared by scenes that sign
// themselves. Polylines of x, y pairs in glyph units: x-height 1, baseline at y = 0, y up, slant applied.
const glyphs: Record<string, number[][]> = {
  j: [[0.55, 1, 0.55, -0.35, 0.38, -0.58, 0.08, -0.52], [0.55, 1.38, 0.56, 1.42]],
  o: [[0.5, 0, 0.15, 0.15, 0.05, 0.5, 0.15, 0.85, 0.5, 1, 0.85, 0.85, 0.95, 0.5, 0.85, 0.15, 0.5, 0]],
  n: [[0.05, 1, 0.05, 0], [0.05, 0.6, 0.25, 0.92, 0.52, 1.02, 0.8, 0.92, 0.94, 0.62, 0.94, 0]],
  e: [[0.1, 0.5, 0.9, 0.5, 0.85, 0.8, 0.55, 1, 0.25, 0.9, 0.08, 0.6, 0.1, 0.3, 0.3, 0.05, 0.6, 0, 0.9, 0.15]],
}
const flourish = [-0.1, -0.78, 1.8, -0.86, 3.6, -0.78, 5.1, -0.55, 5.6, -0.3]
const SHEAR = 0.24
const ADVANCE = 1.22

/** Centre of the signature's bounds, in glyph units. */
export const SIGNATURE_CENTER = [3.05, 0.35] as const

function slant(path: number[], dx: number) {
  return path.map((v, i) => (i % 2 ? v : v + dx + path[i + 1] * SHEAR))
}
export const signaturePaths: number[][] = [
  ...[...'jonee'].flatMap((letter, i) => glyphs[letter].map(path => slant(path, i * ADVANCE))),
  slant(flourish, 0),
]

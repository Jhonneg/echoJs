// One road coordinate in metres drives every moving part of the preview.
// The route repeats after 5 km. A small local frame keeps precision stable.
export const LOOP = 5000
export const SPEED = 55 / 3.6
// An integer number of wheel turns avoids a jump at the loop boundary.
export const RADIUS = LOOP / (2300 * 2 * Math.PI)
export const curvature = (2 * Math.PI) / LOOP
export function advance(distance: number, seconds: number) {
  const dt = Number.isFinite(seconds) ? Math.min(0.1, Math.max(0, seconds)) : 0
  return (distance + SPEED * dt) % LOOP
}

export function framing(aspect: number) {
  // Keep the wide rear shoulders in frame on phones without distorting the lens.
  const tan = Math.max(0.395, Math.min(0.59, 0.79 / aspect))
  const distance = 1.04 / Math.min(0.316, tan * aspect * 0.76)
  return { fov: (Math.atan(tan) * 360) / Math.PI, z: 2.16 + distance, height: 0.52 + distance * tan * 0.59 }
}

// Smooth periodic heave and pitch represent small variations in pavement.
export function chassisPose(s: number) {
  const phase = s * curvature
  return {
    heave: 0.007 * Math.sin(phase * 485) + 0.003 * Math.sin(phase * 1241),
    pitch: 0.003 * Math.sin(phase * 422),
    turn: Math.sin(phase * 8 + 1.5),
    wheel: -s / RADIUS,
  }
}

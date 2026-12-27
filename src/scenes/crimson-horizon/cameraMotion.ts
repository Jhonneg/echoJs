export const createViewMotion = () => ({ x: 0, y: 0 })
export const VIEW_LIMITS = { x: 1.6, y: 0.85 }
export function updateViewMotion(view: ReturnType<typeof createViewMotion>, target: { x: number, y: number }, delta: number, reducedMotion: boolean) {
  const dt = Math.max(0, Math.min(Number.isFinite(delta) ? delta : 0, 0.05))
  const clamp = (value: number) => Number.isFinite(value) ? Math.max(-1, Math.min(1, value)) : 0
  const mix = 1 - Math.exp(-dt / 0.18)
  view.x = reducedMotion ? 0 : view.x + (clamp(target.x) * VIEW_LIMITS.x - view.x) * mix
  view.y = reducedMotion ? 0 : view.y + (clamp(target.y) * VIEW_LIMITS.y - view.y) * mix
}

// One gentle cycle per 12 seconds of steady travel. Bass only changes the sun's size.
const SUN_LIFT = 6.6 * Math.PI / 180, HOVER = .25 * Math.PI / 180
export function hoverAngle(distance: number, reducedMotion: boolean) {
  return reducedMotion ? SUN_LIFT : SUN_LIFT + HOVER * Math.sin(2 * Math.PI * (distance % 288) / 288)
}

/** 42 degrees tall, and taller on narrow screens so the whole sun still fits. */
export function fieldOfView(aspect: number) {
  const narrowest = Math.tan(14.5 * Math.PI / 180)
  return Math.max(42, 2 * Math.atan(narrowest / Math.max(.2, aspect)) * 180 / Math.PI)
}

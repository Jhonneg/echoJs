export type Aim = { x: number, y: number }

export function createBayView() {
  return { x: 0, y: 0, vx: 0, vy: 0 }
}

function bounded(value: number) {
  return Number.isFinite(value) ? Math.max(-1, Math.min(1, value)) : 0
}

// Exact critically damped spring for a fixed target over one frame. Keeping
// velocity through direction changes softens both the start and the return.
export function updateBayView(view: ReturnType<typeof createBayView>, aim: Aim, aspect: number,
  delta: number, reduced: boolean) {
  if (reduced) {
    view.x = view.y = view.vx = view.vy = 0
    return
  }
  // Shorten the lateral track in portrait to keep the palms in frame.
  const x = bounded(aim.x) * Math.min(1.55, aspect * 1.05)
  const y = bounded(aim.y) * .32
  const dt = Number.isFinite(delta) ? Math.min(.05, Math.max(0, delta)) : 0
  const rate = 9
  const decay = Math.exp(-rate * dt)
  const dx = view.x - x, dy = view.y - y
  const ax = view.vx + rate * dx, ay = view.vy + rate * dy
  view.x = x + (dx + ax * dt) * decay
  view.y = y + (dy + ay * dt) * decay
  view.vx = (view.vx - rate * ax * dt) * decay
  view.vy = (view.vy - rate * ay * dt) * decay

  // Stop refreshing the reflection once the residual movement is subpixel.
  if (Math.abs(view.x - x) < .0001 && Math.abs(view.vx) < .001) {
    view.x = x
    view.vx = 0
  }
  if (Math.abs(view.y - y) < .0001 && Math.abs(view.vy) < .001) {
    view.y = y
    view.vy = 0
  }
}

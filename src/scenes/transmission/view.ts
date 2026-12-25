// One world unit is one pixel on the original 1672 × 941 front elevation.
export const distance = 3900
export const floorY = -280

export function fieldOfView(aspect: number) {
  // Preserve the 94% vertical fit. Allow room for the back corners in portrait.
  const height = Math.max(941 / .94, 1672 / (1.68 * aspect))
  return 360 / Math.PI * Math.atan(height / (2 * distance))
}

export function createView() {
  return { time: 0, x: 0, y: 0, z: distance, pan: 0, tilt: 0 }
}

export function advanceView(view: ReturnType<typeof createView>, aim: { x: number, y: number },
  delta: number, reduced: boolean) {
  if (reduced) {
    Object.assign(view, createView())
    return
  }
  const dt = Math.min(.05, Math.max(0, delta))
  const follow = 1 - Math.exp(-4 * dt)
  view.pan += (Math.max(-1, Math.min(1, aim.x)) - view.pan) * follow
  view.tilt += (Math.max(-1, Math.min(1, aim.y)) - view.tilt) * follow
  view.time += dt
  // A constant-radius arc keeps the set anchored while the sides come into view.
  const yaw = .17 * Math.sin(view.time * .28) + .164 * view.pan
  // The lens can rise over the top of the set but must stay off the floor.
  const pitch = .017 * Math.sin(view.time * .39) + (view.tilt > 0 ? .084 : .012) * view.tilt
  view.x = distance * Math.sin(yaw) * Math.cos(pitch)
  view.y = distance * Math.sin(pitch)
  view.z = distance * Math.cos(yaw) * Math.cos(pitch)
}

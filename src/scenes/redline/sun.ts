// Direction in the sky's projection plane, at unit depth. Keep the sphere
// behind the 440 m scenery and inside the camera's 800 m far plane.
export const sun = { x: .035, y: .115, depth: 620, radius: .1 } as const

// Dusk lowers the sun until only its top edge clears the hills.
export function sunHeight(dusk: number) {
  return sun.y - .137 * dusk
}

export function sunScale(beat: number) {
  return 1 + .15 * Math.min(1, Math.max(0, beat))
}

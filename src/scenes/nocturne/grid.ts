import { clampSignal } from '../../audio/signal.ts'
import type { NocturneVisualState } from './visualState.ts'

export const FLOORS = 24
export const SPAN = 18

// Three towers with a continuous circuit across their connecting bridges.
// One brightness per storey or cable segment, independent of geometry count.
export function createGrid() {
  return {
    floors: new Float32Array(3 * FLOORS),
    conduit: new Float32Array(2 * SPAN),
    drops: 0,
    outage: Infinity,
    // A wave lasts 835 ms. At most four can overlap at 240 ms spacing.
    pulses: Array.from({ length: 4 }, () => ({ age: Infinity, strength: 0 })),
    latest: 0,
  }
}

const ramp = (x: number) => {
  const t = Math.min(1, Math.max(0, x))
  return t * t * (3 - 2 * t)
}

export function updateGrid(
  grid: ReturnType<typeof createGrid>,
  state: NocturneVisualState,
  delta: number,
  gain: number,
  reduced: boolean
) {
  const { song, channels, ripples } = state
  gain = clampSignal(gain)
  const live = gain > 0 && !reduced
  const dt = Number.isFinite(delta) ? Math.max(0, Math.min(0.1, delta)) : 0
  const drop = song.structure.drops > grid.drops
  grid.drops = song.structure.drops
  grid.outage = !live ? Infinity : drop ? 0 : grid.outage + dt
  for (const pulse of grid.pulses) pulse.age = live ? pulse.age + dt : Infinity
  if (live && ripples.impact > 0 && grid.pulses[grid.latest].age >= 0.24) {
    grid.latest = (grid.latest + 1) % grid.pulses.length
    const pulse = grid.pulses[grid.latest]
    pulse.age = 0
    pulse.strength = ripples.impact
  }

  // The blackout travels left to right. Leave the street, train and aviation
  // beacons alone. A short crest follows the leading edge of restored power.
  for (let tower = 0; tower < 3; tower++) {
    const band = tower === 0 ? channels.magentaMain : tower === 1 ? channels.cyanWindows : channels.violet
    const age = grid.outage - tower * 0.22
    const cut = ramp(age / 0.16)
    for (let row = 0; row < FLOORS; row++) {
      const height = (row + 0.5) / FLOORS
      const charge = ramp((song.build - height * 0.84) * 6)
      const restore = age - 0.34 - height * 0.45
      const returning = ramp(restore / 0.16)
      const crest = returning * (1 - ramp((restore - 0.16) / 0.62))
      const power = 1 - gain * cut * (1 - returning)
      const base = 0.14 + band.level * 0.86 + charge * 0.5
      grid.floors[tower * FLOORS + row] = clampSignal(base * power + gain * crest * 0.86)
    }
  }
  for (let i = 0; i < grid.conduit.length; i++) {
    const t = i / (grid.conduit.length - 1)
    let beat = 0
    for (const pulse of grid.pulses) {
      const arrival = pulse.age - t * 0.58
      if (arrival < 0 || arrival >= 0.255) continue
      beat = Math.max(beat, pulse.strength * ramp(arrival / 0.045) * (1 - ramp((arrival - 0.045) / 0.21)))
    }
    const age = grid.outage - t * 0.44
    const power = 1 - gain * ramp(age / 0.16) * (1 - ramp((age - 0.44) / 0.26))
    grid.conduit[i] = clampSignal((0.1 + 0.48 * song.build + beat) * power)
  }
}

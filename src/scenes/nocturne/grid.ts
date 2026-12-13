import { clampSignal, smooth } from '../../audio/signal.ts'
import type { NocturneVisualState } from './visualState.ts'
import type { SongShape } from './songShape.ts'

export const FLOORS = 24
export const SPAN = 18
export const CURB = 40

// Three towers with a continuous circuit across their connecting bridges.
// One brightness per storey or cable segment, independent of geometry count.
export function createGrid() {
  return {
    floors: new Float32Array(3 * FLOORS),
    shafts: new Float32Array(3 * FLOORS),
    contours: new Float32Array(3 * FLOORS),
    occupancy: 0,
    charge: 0,
    power: 0,
    rhythm: 0,
    awake: false,
    phase: 0,
    deck: new Float32Array(2 * SPAN),
    conduit: new Float32Array(2 * SPAN),
    curb: new Float32Array(CURB),
    gold: new Float32Array(CURB),
    drops: 0,
    dropAge: Infinity,
    // A wave lasts 835 ms. At most four can overlap at 240 ms spacing.
    pulses: Array.from({ length: 4 }, () => ({ age: Infinity, strength: 0 })),
    latest: 0,
  }
}

const ramp = (x: number) => {
  const t = Math.min(1, Math.max(0, x))
  return t * t * (3 - 2 * t)
}

// Only the curb strips carry individual bass waves.
function waveAt(grid: ReturnType<typeof createGrid>, t: number) {
  let beat = 0
  for (const pulse of grid.pulses) {
    const arrival = pulse.age - t * 0.58
    if (arrival < 0 || arrival >= 0.255) continue
    beat = Math.max(beat, pulse.strength * ramp(arrival / 0.045) * (1 - ramp((arrival - 0.045) / 0.21)))
  }
  return beat
}

export function updateGrid(
  grid: ReturnType<typeof createGrid>,
  state: NocturneVisualState,
  delta: number,
  gain: number,
  reduced: boolean
) {
  const { song, bassHit } = state
  gain = clampSignal(gain)
  const live = gain > 0 && !reduced
  const dt = Number.isFinite(delta) ? Math.max(0, Math.min(0.1, delta)) : 0
  const drop = song.structure.drops > grid.drops
  grid.drops = song.structure.drops
  grid.dropAge = !live ? Infinity : drop ? 0 : grid.dropAge + dt
  for (const pulse of grid.pulses) pulse.age = live ? pulse.age + dt : Infinity
  if (live && bassHit > 0 && grid.pulses[grid.latest].age >= 0.24) {
    grid.latest = (grid.latest + 1) % grid.pulses.length
    const pulse = grid.pulses[grid.latest]
    pulse.age = 0
    pulse.strength = bassHit
  }

  // Near to far. Build from the gate toward the listener, then send a
  // single amber surge back to the gate.
  const groove = live ? song.groove * (1 - song.breakdown) : 0
  for (let i = 0; i < CURB; i++) {
    const t = i / (CURB - 1)
    const charge = ramp((song.build - (1 - t) * .82) * 6)
    const age = grid.dropAge - t * .61
    grid.gold[i] = gain * ramp(age / .12) * (1 - ramp((age - .12) / .62))
    grid.curb[i] = clampSignal(charge * .78 + groove * (.15 + waveAt(grid, t)))
  }

  updateTowers(grid, song, dt, gain, reduced)
}

// Travel at a bounded speed so a short change in the music cannot light a
// whole tower. Rise and retreat times are seconds for the full height.
function travel(value: number, target: number, dt: number, rise: number, retreat: number) {
  return value < target ? Math.min(target, value + dt / rise) : Math.max(target, value - dt / retreat)
}

function updateTowers(grid: ReturnType<typeof createGrid>, song: SongShape, dt: number, gain: number, reduced: boolean) {
  const { since, section, sectionAvg } = song.structure
  const playing = since > 0 && gain > 0
  // The scene already scales these signals by reactivity. Use unscaled
  // thresholds for the choreography and apply gain to the lamps below.
  const quiet = playing ? ramp(song.breakdown / gain) : 1
  const presence = ramp((since - 2) / 5) * ramp((sectionAvg - .09) / .07) * (1 - quiet)
  const occupied = presence * (.36 + .64 * section)
  const build = playing ? clampSignal(song.build / gain) * (1 - quiet) : 0

  // A drop opens all three towers together. Sustained rhythm can also
  // wake them. Separate thresholds keep short lulls from restarting them.
  const live = playing && !reduced
  grid.rhythm = live ? smooth(grid.rhythm, clampSignal(song.groove / gain), dt, 1.8, 2.4) : 0
  const recentDrop = grid.dropAge < 5 && grid.dropAge < since
  grid.awake = live && quiet < .46 && (recentDrop || grid.rhythm > (grid.awake ? .28 : .56))
  grid.power = !gain || reduced ? 0 : travel(grid.power, grid.awake ? 1 : 0, dt, 2.4, 5.5)
  grid.occupancy = gain ? smooth(grid.occupancy, occupied, dt, 2.5, 3) : 0
  grid.charge = gain ? travel(grid.charge, grid.awake ? 1 : build, dt, 4, 6) : 0
  if (grid.power > 0) grid.phase = (grid.phase + dt / 12) % 1
  else grid.phase = 0

  for (let tower = 0; tower < 3; tower++) {
    for (let row = 0; row < FLOORS; row++) {
      const index = tower * FLOORS + row
      const height = (row + .5) / FLOORS
      // Stagger three-storey groups across the facades. Only the vertical
      // shafts follow the build. The outer frame is reserved for awakening.
      const bank = (Math.floor(row / 3) * 5 + tower * 3) % 8
      const windows = ramp((grid.occupancy - bank * .078 - height * .13) / .27)
      const frame = ramp((grid.power - height * .46) / .54)
      const shaft = reduced ? grid.charge : ramp((grid.charge - height * .74) / .26)
      grid.floors[index] = gain * (.44 * windows + .29 * frame)
      grid.shafts[index] = gain * .92 * Math.max(shaft, frame)
      grid.contours[index] = gain * .88 * frame
    }
  }

  // Broad bands of light drift along the suspended cables. Their travel
  // is continuous through the groove, independent of kick timing.
  for (let i = 0; i < grid.conduit.length; i++) {
    const t = i / (grid.conduit.length - 1)
    const flow = .5 + .5 * Math.cos(2 * Math.PI * (t - grid.phase))
    grid.deck[i] = gain * (.36 * grid.occupancy + .38 * grid.power)
    grid.conduit[i] = gain * (.13 * grid.occupancy + grid.power * (.37 + .46 * flow ** 3))
  }
}

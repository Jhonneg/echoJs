import { createGrid } from './grid.ts'
import { createSigns } from './signs.ts'
import { clampSignal } from '../../audio/signal.ts'
import type { SongShape } from './songShape.ts'

// The original six-metre service alley now frames a wider railway cutting.
// Keep the existing facade modules in their own local coordinates.
export const STREET_SCALE = 1.8
export const RAIL = { entry: -6.4, exit: 32, expressSeconds: 4, recovery: 12 }

export function createDistrict() {
  return {
    session: -1,
    drops: 0,
    clock: 0,
    grid: createGrid(),
    signs: createSigns(),
    sign: 0,
    shop: 0,
    approach: 0,
    crossing: false,
    express: false,
    x: RAIL.entry,
    progress: 0,
    duration: 0,
    schedule: 0,
    cooldown: 0,
    passages: 0,
    impact: 0,
    hitAge: 1,
  }
}
export type District = ReturnType<typeof createDistrict>

// A single track. Integrate the timetable so changing sections never teleports
// a train. A drop takes priority until a scheduled train is on the bridge.
export function updateDistrict(
  d: District,
  song: SongShape,
  dt: number,
  gain: number,
  reduced: boolean,
  bass: number,
  hit: number,
  shop = 0
) {
  const { structure } = song
  const delta = Number.isFinite(dt) ? Math.min(0.1, Math.max(0, dt)) : 0
  const enabled = gain > 0 && !reduced
  if (song.session !== d.session) {
    const { lead } = d.signs // the satellite keeps its place, as the clock does
    Object.assign(d, createDistrict(), { session: song.session, clock: d.clock })
    d.signs.lead = lead
  }
  const drop = enabled && structure.drops > d.drops
  d.drops = structure.drops
  d.sign = bass
  d.shop = shop
  const energy = enabled ? clampSignal(structure.section * gain) : 0
  d.approach = enabled ? song.build : 0
  if (reduced) {
    d.crossing = d.express = false
    d.schedule = d.impact = 0
    d.hitAge = 1
    return
  }
  d.clock += delta * (1 + energy * 0.5)
  d.cooldown = Math.max(0, d.cooldown - delta)
  d.hitAge += delta
  if (enabled && hit > 0) {
    d.impact = hit
    d.hitAge = 0
  } else if (!enabled) d.impact = 0

  const variation = Math.sin(d.passages * 5.2 + 1)
  const interval = energy < 0.3 ? 75 + variation * 15 : energy < 0.7 ? 45 + variation * 10 : 27 + variation * 7
  d.schedule += delta / interval
  if (!d.crossing && d.cooldown === 0 && (drop || (d.schedule >= 1 && d.approach < 0.2))) {
    d.express = drop
    d.duration = drop
      ? RAIL.expressSeconds
      : energy < 0.3
        ? 14 + variation * 2
        : energy < 0.7
          ? 8.5 + variation * 1.5
          : 5 + variation
    d.crossing = true
    d.progress = d.schedule = 0
    d.cooldown = RAIL.recovery
    d.passages++
  }
  if (d.crossing) {
    d.progress = Math.min(1, d.progress + delta / d.duration)
    d.x = RAIL.entry + (RAIL.exit - RAIL.entry) * d.progress
    if (d.progress >= 1) d.crossing = d.express = false
  }
}

// A paired run of signals fans out from the centre in 240 ms. Light the
// first pair on the attack frame, including at lower frame rates.
export function signalLevel(d: District, distance: number) {
  const age = d.hitAge - distance * .24
  return age < 0 ? 0 : d.impact * (1 - clampSignal(age / .23)) ** 2
}

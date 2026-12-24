import { musicFeaturesFresh, type MusicFeaturesV1 } from '../../audio/musicFeatures.ts'
import { createStreaks, updateStreaks } from './streaks.ts'

export function createBayLights() {
  // Both cameras share the city and atmosphere bands (low, mid, high).
  return {
    session: -1, levels: new Float32Array(3), arc: new Float32Array(2),
    atmosphere: new Float32Array(3), sky: createStreaks(),
  }
}

function envelope(level: number, energy: number, gain: number, dt: number, attack: number, release: number) {
  const input = Number.isFinite(energy) ? Math.min(1, Math.max(0, energy)) : 0
  const target = gain * input / (.12 + .88 * input)
  const next = level + (target - level) * -Math.expm1(-dt / (target > level ? attack : release))
  return next < .0001 && !target ? 0 : next
}

export function updateBayLights(
  lights: ReturnType<typeof createBayLights>, features: MusicFeaturesV1,
  now: number, delta: number, reactivity: number, reduced: boolean,
) {
  const { levels, arc, atmosphere } = lights
  const gain = reduced || !Number.isFinite(reactivity) ? 0 : Math.min(1, Math.max(0, reactivity))
  const live = musicFeaturesFresh(features, now)
  const dt = Number.isFinite(delta) ? Math.min(.1, Math.max(0, delta)) : 0
  updateStreaks(lights.sky, features, now, dt, live, gain)
  // Pausing can advance the session too. Let the glow fade until fresh
  // input arrives, then start a new session without carrying any old light.
  if (!gain || (live && lights.session !== features.session)) {
    levels.fill(0)
    arc.fill(0)
    atmosphere.fill(0)
    if (!gain) return
    lights.session = features.session
  }
  const drive = live ? gain : 0
  const { low, mid, high, overall } = features.energy
  levels[0] = envelope(levels[0], low, drive, dt, .055, .28)
  levels[1] = envelope(levels[1], mid, drive, dt, .11, .36)
  levels[2] = envelope(levels[2], high, drive, dt, .035, .18)

  // Catch short kicks sooner than the waterfront, with the same release.
  arc[0] = envelope(arc[0], low, drive, dt, .04, .28)
  arc[1] = envelope(arc[1], overall, drive, dt, .95, 1.35)

  // Let individual hits pass before the horizon and clouds fully light up.
  atmosphere[0] = envelope(atmosphere[0], low, drive, dt, .85, 1.5)
  atmosphere[1] = envelope(atmosphere[1], mid, drive, dt, .58, 1.15)
  atmosphere[2] = envelope(atmosphere[2], high, drive, dt, .42, .96)
}

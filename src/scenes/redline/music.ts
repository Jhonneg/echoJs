import { musicFeaturesFresh, type MusicFeaturesV1 } from '../../audio/musicFeatures.ts'
import { createStructure, resetStructure, updateStructure } from '../../audio/music/structure.ts'

const clamp = (x: number) => Number.isFinite(x) ? Math.max(0, Math.min(1, x)) : 0
// Match the six-band compression used to calibrate the shared structure detector.
const knee = (x: number) => clamp(x) / (clamp(x) + 0.18)
const follow = (from: number, to: number, dt: number, tau: number) => from + (to - from) * -Math.expm1(-dt / tau)

export function createLighting() {
  return {
    structure: createStructure(), session: -1, sequence: 0,
    warmth: 0, rays: 0, glint: 0, waveAge: 1, waveStrength: 0,
    sustain: 0, holdUntil: -Infinity, dropBass: 0, dropEnergy: 0,
  }
}
export type Lighting = ReturnType<typeof createLighting>

// Launch once per section. Strong beats renew the speed hold only.
function updateTurbo(light: Lighting, dropped: boolean, strength: number, now: number, dt: number) {
  const { bassFast, energyFast, gap } = light.structure
  if (!strength) {
    light.holdUntil = -Infinity
  } else if (dropped && now >= light.holdUntil) {
    light.dropBass = bassFast
    light.dropEnergy = energyFast
    light.holdUntil = now + 1.4
  } else if (now < light.holdUntil && gap === 0) {
    // Compare smoothed levels against this drop, so quieter tracks can hold
    // speed too. Don't refresh on silence while the detector freezes its levels.
    light.dropBass = Math.max(light.dropBass, bassFast)
    light.dropEnergy = Math.max(light.dropEnergy, energyFast)
    if (bassFast >= light.dropBass * 0.55 && energyFast >= light.dropEnergy * 0.65) {
      light.holdUntil = now + 1.4
    }
  }
  const target = now < light.holdUntil ? strength : 0
  // A cancelled boost keeps its quick fade even if playback resumes mid-fade.
  const release = light.holdUntil === -Infinity ? 0.16 : 0.42
  light.sustain = follow(light.sustain, target, dt, target > light.sustain ? 0.09 : release)
  if (light.sustain < 0.001) light.sustain = 0
}

export function updateLighting(
  light: Lighting, features: MusicFeaturesV1, now: number, seconds: number, reactivity: number, reduced: boolean
) {
  const dt = Number.isFinite(seconds) ? Math.max(0, Math.min(0.1, seconds)) : 0
  const gain = reduced ? 0 : clamp(reactivity)
  const session = gain ? features.session : -1
  if (light.session !== session) {
    resetStructure(light.structure)
    light.session = session
    light.sequence = features.sequence
    light.waveAge = 1
    light.holdUntil = -Infinity
    light.sustain = 0
    light.waveStrength = light.warmth = light.rays = light.glint = 0
  }
  if (!gain) return

  const live = musicFeaturesFresh(features, now)
  const bands = features.energy.six
  const bass = knee(Math.max(bands.bass, bands.subBass))
  const mids = knee((bands.lowMids + bands.highMids) / 2)
  const highs = knee((bands.presence + bands.air) / 2)
  const drops = light.structure.drops
  updateStructure(light.structure, bass, mids, highs, live, dt, now)
  const { section, build, drop, since } = light.structure
  const strength = live && since > 0 ? gain : 0
  updateTurbo(light, light.structure.drops > drops, strength, now, dt)
  light.warmth = follow(light.warmth, strength * clamp(section * 0.68 + mids * 0.6), dt, 0.48)
  light.rays = follow(light.rays, strength * clamp(build * 0.8 + drop), dt, 0.22)
  light.glint = follow(light.glint, strength * clamp(highs * 2.4), dt, 0.11)

  // One travelling reflection per low onset. Ignore history on scene entry,
  // and let each sweep leave the foreground before accepting another.
  light.waveAge = Math.min(1, light.waveAge + dt)
  if (light.waveAge === 1) light.waveStrength = 0
  else if (!live) light.waveStrength *= Math.exp(-dt / 0.12)
  if (live && light.waveAge >= 0.28 && features.sequence > light.sequence) {
    for (const event of features.events) {
      if (event.session !== light.session || event.sequence <= light.sequence || event.band !== 'low') continue
      const age = now - event.timeSeconds
      if (age < 0 || age > 0.25 || event.strength <= 0) continue
      light.waveAge = age
      light.waveStrength = gain * Math.sqrt(clamp(event.strength * 3))
    }
  }
  light.sequence = features.sequence
}

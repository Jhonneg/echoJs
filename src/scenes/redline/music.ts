import { crimsonVisualDrive, onsetEnvelope } from '../crimson-horizon/musicPilot.ts'
import { crimsonLowAccentDrive } from '../crimson-horizon/response.ts'
import { musicFeaturesFresh, type MusicFeaturesV1, type OnsetEvent } from '../../audio/musicFeatures.ts'
import { createStructure, resetStructure, updateStructure } from '../../audio/music/structure.ts'

const clamp = (x: number) => Number.isFinite(x) ? Math.max(0, Math.min(1, x)) : 0
// Match the six-band compression used to calibrate the shared structure detector.
const knee = (x: number) => clamp(x) / (clamp(x) + 0.18)
const follow = (from: number, to: number, dt: number, tau: number) => from + (to - from) * -Math.expm1(-dt / tau)
const accent = (level: number, target: number, dt: number, attack: number, release: number) =>
  follow(level, target, dt, target > level ? attack : release)

export function createLighting() {
  return {
    structure: createStructure(), session: -1, sequence: 0,
    warmth: 0, rays: 0, glint: 0, sunPulse: 0, waveAge: 1, waveStrength: 0,
    sunBody: 0, sunHits: [] as OnsetEvent[],
    horizonGlow: 0, terrainLight: 0, terrainPhase: 0, markerLight: 0,
    sustain: 0, holdUntil: -Infinity, dropBass: 0, dropEnergy: 0,
    played: 0, silent: 0, dusk: 0,
    dip: 0, dipSpeed: 0, flame: 0, flameTarget: 0, flameWait: 0, kickPeak: 0,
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

// Kicks push the body down on a damped spring and fire the exhausts.
const spring = { rate: 7.3, swing: 14.6 }
const flameSpacing = 0.3

function kick(light: Lighting, strength: number, gain: number) {
  // Judge each kick against the recent strongest one, so quiet songs react too
  // and the smaller bass notes between kicks don't.
  const strong = strength >= light.kickPeak * 0.6
  light.kickPeak = Math.max(light.kickPeak, strength)
  if (!strong) return
  const force = gain * (0.45 + 0.55 * crimsonLowAccentDrive(strength))
  // Scaled so that one full kick from rest reaches a dip of about 1.
  light.dipSpeed = Math.max(light.dipSpeed, 26 * force)
  if (light.flameWait > 0) return
  light.flameTarget = force
  light.flameWait = flameSpacing
}

function updateKick(light: Lighting, dt: number) {
  const { rate, swing } = spring
  const fade = Math.exp(-rate * dt), cos = Math.cos(swing * dt), sin = Math.sin(swing * dt)
  const { dip, dipSpeed } = light
  light.dip = fade * (dip * cos + (dipSpeed + rate * dip) / swing * sin)
  light.dipSpeed = fade * (dipSpeed * cos - (rate * dipSpeed + (rate * rate + swing * swing) * dip) / swing * sin)
  if (Math.abs(light.dip) < 0.0005 && Math.abs(light.dipSpeed) < 0.01) light.dip = light.dipSpeed = 0
  light.kickPeak *= Math.exp(-dt / 4)
  light.flameWait = Math.max(0, light.flameWait - dt)
  light.flame = accent(light.flame, light.flameTarget, dt, 0.018, 0.1)
  light.flameTarget *= Math.exp(-dt / 0.05)
  if (light.flame < 0.001) light.flame = 0
}

// Evening falls over a long song: sunset until 45 s, dusk from four minutes. Endless
// mixes come back to sunset, so the drive keeps changing.
export function duskAt(played: number) {
  const ease = (from: number, to: number) => {
    const t = clamp((played - from) / (to - from))
    return t * t * (3 - 2 * t)
  }
  return ease(45, 240) * (1 - ease(420, 540))
}

function updateDusk(light: Lighting, playing: boolean, dt: number) {
  light.silent = playing ? 0 : light.silent + dt
  if (playing) light.played = (light.played + dt) % 560
  // A pause between verses keeps the hour. The end of the song starts a new evening.
  else if (light.silent > 2.5) light.played = 0
  // Follow slowly enough that a new song never jumps the sun back up.
  light.dusk = follow(light.dusk, duskAt(light.played), dt, 5)
  if (light.dusk < 0.0005) light.dusk = 0
}

export function updateLighting(
  light: Lighting, features: MusicFeaturesV1, now: number, seconds: number, reactivity: number, reduced: boolean
) {
  const dt = Number.isFinite(seconds) ? Math.max(0, Math.min(0.1, seconds)) : 0
  const gain = reduced ? 0 : clamp(reactivity)
  const session = gain ? features.session : -1
  if (light.session !== session) {
    resetStructure(light.structure, features.song)
    light.session = session
    light.sequence = features.sequence
    light.waveAge = 1
    light.sunBody = light.sunPulse = 0
    light.sunHits.length = 0
    light.horizonGlow = light.terrainLight = light.terrainPhase = light.markerLight = 0
    light.played = light.silent = 0
    if (!gain) light.dusk = 0
    light.holdUntil = -Infinity
    light.sustain = 0
    light.waveStrength = light.warmth = light.rays = light.glint = 0
    light.dip = light.dipSpeed = light.flame = light.flameTarget = light.flameWait = light.kickPeak = 0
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
  updateDusk(light, live && Math.max(bass, mids, highs) > 0.02, dt)
  updateTurbo(light, light.structure.drops > drops, strength, now, dt)
  light.warmth = follow(light.warmth, strength * clamp(section * 0.68 + mids * 0.6), dt, 0.48)
  light.rays = follow(light.rays, strength * clamp(build * 0.8 + drop), dt, 0.22)
  // Use the narrow bands for sustained notes as well as percussive onsets.
  light.horizonGlow = accent(light.horizonGlow, strength * clamp(1.7 * knee(bands.subBass)), dt, .085, .32)
  light.terrainLight = accent(light.terrainLight, strength * clamp(1.9 * knee(bands.lowMids)), dt, .055, .28)
  light.markerLight = accent(light.markerLight, strength * clamp(2.1 * knee(bands.highMids)), dt, .025, .13)
  light.glint = accent(light.glint, strength * clamp(2.4 * knee(Math.max(bands.presence, bands.air))), dt, .012, .075)
  light.terrainPhase = (light.terrainPhase + dt * light.terrainLight * 5) % (2 * Math.PI)

  // Match Crimson Horizon's sustained bass response. Let overlapping attacks
  // share one small accent instead of restarting the whole expansion.
  const body = live ? crimsonVisualDrive(bands.bass) * gain : 0
  light.sunBody = accent(light.sunBody, body, Math.min(dt, .05), .18, .65)
  if (!body && light.sunBody < .0001) light.sunBody = 0
  if (!live) light.sunHits.length = 0

  light.waveAge = Math.min(1, light.waveAge + dt)
  if (light.waveAge === 1) light.waveStrength = 0
  else if (!live) light.waveStrength *= Math.exp(-dt / 0.12)
  if (live && features.sequence > light.sequence) {
    for (const event of features.events) {
      if (event.session !== light.session || event.sequence <= light.sequence) continue
      if (event.band === 'low' && now - event.emittedAtSeconds <= .25) {
        light.sunHits.push(event)
        if (event.strength > 0) kick(light, event.strength, gain)
      }
      const age = now - event.timeSeconds
      if (age < 0 || age > 0.25 || event.strength <= 0) continue
      if (event.band === 'mid' && light.waveAge >= 0.28) {
        light.waveAge = age
        light.waveStrength = gain * Math.sqrt(clamp(event.strength * 3))
      }
    }
  }
  updateKick(light, dt)
  let hit = 0
  for (let i = light.sunHits.length - 1; i >= 0; i--) {
    const event = light.sunHits[i]
    const age = now - event.emittedAtSeconds
    if (age > 2) light.sunHits.splice(i, 1)
    else hit = Math.max(hit, crimsonLowAccentDrive(event.strength) * onsetEnvelope(age) * gain)
  }
  // Crimson mixes 15% body with 5% attack. Keep that ratio within Redline's 15% cap.
  light.sunPulse = .75 * light.sunBody + .25 * hit
  light.sequence = features.sequence
}

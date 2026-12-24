import { clampSignal, smooth } from '../../audio/signal.ts'

// How the two neon signs answer the music. LAIN's letters light from top to bottom on a bass hit
// and settle back; between hits they return to the full steady glow. BIDU's satellite and ring speed up and brighten through a build, then the ring
// sends out one pulse on the drop. At rest both signs look exactly as they do without music.
export const SIGNS = {
  letters: 4,
  step: 0.06, // s between one letter and the next
  attack: 0.025, // s; time constants
  release: 0.17,
  gap: 0.24, // s; the last letter is lit before another sweep may start
  hitGain: 1.7, // accepted hits run from about .35 to .65
  orbit: 1.14, // radians per second at rest
  rush: 4, // extra orbits per orbit at a full build
  pulse: 1.1, // s for the ring to spread and fade
}

export function createSigns() {
  return { letters: new Float32Array(SIGNS.letters), sweepAge: Infinity, sweepStrength: 0, focus: 0,
    charge: 0, lead: 0, drops: 0, pulseAge: Infinity, pulseStrength: 0 }
}
export type Signs = ReturnType<typeof createSigns>

export function updateSigns(s: Signs, hit: number, build: number, drops: number, delta: number, gain: number, reduced: boolean) {
  const dropped = drops > s.drops
  s.drops = drops
  if (reduced) {
    s.letters.fill(0)
    s.sweepAge = s.pulseAge = Infinity
    s.charge = s.focus = 0
    return
  }
  const dt = Number.isFinite(delta) ? Math.max(0, Math.min(0.1, delta)) : 0
  const live = gain > 0
  s.sweepAge = live ? s.sweepAge + dt : Infinity
  s.pulseAge = live ? s.pulseAge + dt : Infinity
  if (live && hit > 0 && s.sweepAge >= SIGNS.gap) {
    s.sweepAge = 0
    s.sweepStrength = clampSignal(hit * SIGNS.hitGain)
  }
  // While hits keep coming, waiting letters dim a little so that the lit one stands out.
  s.focus = smooth(s.focus, s.sweepAge < 1.2 ? 1 : 0, dt, 0.12, 0.9)
  for (let i = 0; i < SIGNS.letters; i++) {
    const age = s.sweepAge - i * SIGNS.step
    // Hold each letter just long enough to reach full, at any frame rate.
    const lit = age >= 0 && age < SIGNS.step
    s.letters[i] = lit ? Math.max(s.letters[i], smooth(s.letters[i], s.sweepStrength, Math.max(dt, 1 / 60), SIGNS.attack, SIGNS.release))
      : smooth(s.letters[i], 0, dt, SIGNS.attack, SIGNS.release)
  }
  s.charge = smooth(s.charge, live ? clampSignal(build) : 0, dt, 0.3, 0.8)
  s.lead = (s.lead + dt * SIGNS.orbit * SIGNS.rush * s.charge) % (2 * Math.PI)
  if (live && dropped && s.pulseAge >= SIGNS.pulse) {
    s.pulseAge = 0
    s.pulseStrength = clampSignal(gain)
  }
}

/** How far the pulse has spread (0 to 1) and how bright it still is. */
export function signPulse(s: Signs) {
  const t = clampSignal(s.pulseAge / SIGNS.pulse)
  return { spread: 1 - (1 - t) ** 2, level: t < 1 ? s.pulseStrength * (1 - t) ** 1.5 : 0 }
}

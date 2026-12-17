import { clampSignal, smooth } from '../../audio/signal.ts'

const turn = 2 * Math.PI

export function createWindflowerMotion() {
  return {
    seconds: 0, clouds: 0, fog: 0, wind: 0, flies: 0, curtain: 0, energy: 0,
    driftX: 0, driftY: 0,
  }
}

// Keep the shader inputs small during long sessions. Cloud and mist textures
// crossfade at the wrap. All other phases drive whole turns of trigonometry.
export function advanceWindflowerMotion(
  motion: ReturnType<typeof createWindflowerMotion>, delta: number, mids: number, reduced: boolean, surge = 0,
) {
  if (reduced || !Number.isFinite(delta) || delta <= 0) return
  const dt = Math.min(delta, .1)
  motion.seconds += dt
  const t = motion.seconds
  // Integrate velocities so a change of intensity cannot jump or reverse
  // a layer that has been drifting for several minutes.
  motion.clouds = (motion.clouds + dt * (1 + 2.1 * surge) / 43) % 1
  motion.fog = (motion.fog + dt * (1 + 3.2 * surge) / 37) % 1
  motion.wind = (motion.wind + dt * (1 + .82 * surge) * turn / 23) % turn
  motion.flies = (motion.flies + dt * (1 + 1.45 * surge) * turn / 41) % turn

  // Sustain from the same midrange envelope that lifts the mist. Integrate
  // speed so the curtain never jumps when the energy drops away.
  motion.energy = smooth(motion.energy, clampSignal(mids), dt, 1.4, 2.6)
  motion.curtain = (motion.curtain + dt * (turn / 29) * (1 + .65 * motion.energy + 1.8 * surge)) % turn
  motion.driftX = .49 * Math.sin(t * .19) + .16 * Math.sin(t * .37)
  motion.driftY = .32 * Math.sin(t * .24) - .1 * Math.sin(t * .41)
}

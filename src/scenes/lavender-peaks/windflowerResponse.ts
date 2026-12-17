import { clampSignal, smooth } from '../../audio/signal.ts'
import type { LavenderResponse } from './response.ts'

// Eight 50 ms steps carry one gust across the slope in 400 ms.
export const GUST_SAMPLES = 9
const step = .05

export function createWindflowerResponse() {
  return {
    session: -1, horizon: 0, silver: 0, halo: 0, clusters: 0,
    gust: 0, mist: 0, fireflyLift: 0, elapsed: 0, surge: 0, push: 0,
    history: new Float32Array(GUST_SAMPLES), wave: new Float32Array(GUST_SAMPLES),
  }
}

type WindflowerResponse = ReturnType<typeof createWindflowerResponse>

function moveGust(state: WindflowerResponse, target: number, dt: number) {
  const { history, wave } = state
  const previous = state.gust
  state.gust = smooth(previous, target, dt, .055, .14)
  state.elapsed += dt
  // dt is capped at one step. Sample at the boundary, then interpolate between
  // stored bends each frame so the wave advances smoothly at any refresh rate.
  if (state.elapsed >= step) {
    state.elapsed -= step
    history.copyWithin(1, 0)
    history[0] = smooth(previous, target, dt - state.elapsed, .055, .14)
  }
  const fraction = state.elapsed / step
  wave[0] = state.gust
  for (let i = 1; i < wave.length; i++)
    wave[i] = history[i] + (history[i - 1] - history[i]) * fraction
}

export function updateWindflowerResponse(
  state: WindflowerResponse, response: LavenderResponse,
  delta: number, reactivity: number, reduced: boolean,
) {
  const disabled = reduced || clampSignal(reactivity) === 0
  // Let a stopped source fade. A new live source starts without the old wave.
  if (disabled || (state.session !== response.session && response.fresh)) {
    state.horizon = state.silver = state.halo = state.clusters = 0
    state.session = response.session
    state.gust = state.mist = state.fireflyLift = state.elapsed = 0
    state.surge = state.push = 0
    state.history.fill(0)
    state.wave.fill(0)
    if (disabled) return
  }

  // The existing reader has already applied gain and qualified each accent.
  const [air, presence, highMid, lowMid, , sub] = response.ridges
  const dt = Number.isFinite(delta) ? Math.min(step, Math.max(0, delta)) : 0
  const live = response.fresh
  // Only a confirmed opening admits the extra motion. The song's slow
  // intensity and bass body let it recede during a rest within the hold.
  const opening = live ? response.light.opening : 0
  const intensity = response.context.intensity
  const drive = .78 * intensity / (.12 + intensity) + .22 * response.bassBody
  state.surge = smooth(state.surge, opening * drive, dt, .48, 1.35)
  state.push = smooth(state.push, state.surge, dt, 4.5, 3.2)

  // Reserve room in the travelling wave for kicks even at full low mids.
  // Sharpen the attack so successive hits can separate over sustained bass.
  const midWave = clampSignal(1.55 * lowMid.target + 1.2 * lowMid.accent)
  const gust = midWave + .6 * opening * (response.lowPulse ** 2 - midWave)
  const mid = Math.max(lowMid.target, highMid.target)
  const mist = mid / (.2 + .8 * mid)
  // Bring out short, quiet hats without making loud treble lift every firefly further.
  const high = Math.max(0, Math.max(air.target, presence.target) - .002)
  const treble = high / (.043 + high) + .55 * Math.max(air.accent, presence.accent)

  state.horizon = smooth(state.horizon, live ? .22 * sub.target : 0, dt, .18, .65)
  // All moonlit highlights share the suns' bass pulse so the meadow keeps one
  // beat. It carries its own attack and release, including after the music stops.
  state.silver = response.pulse
  // Give the halo more attack than the snow, but soften the leading edge
  // so even a loud kick expands the light over several frames.
  const halo = .65 * response.pulse + .35 * response.lowPulse
  state.halo = response.light.opening > .01 ? smooth(state.halo, live ? halo : 0, dt, .06, .13) : 0
  // High mids still bend flower groups, but no longer light them.
  state.clusters = smooth(state.clusters, live ? clampSignal(2.2 * highMid.target + .8 * highMid.accent) : 0, dt, .045, .19)
  moveGust(state, live ? gust : 0, dt)
  state.mist = smooth(state.mist, live ? mist : 0, dt, .4, .8)
  state.fireflyLift = smooth(state.fireflyLift, live ? clampSignal(treble) : 0, dt, .045, .32)
}

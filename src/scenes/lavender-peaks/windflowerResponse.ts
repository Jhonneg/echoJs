import { clampSignal, smooth } from '../../audio/signal.ts'
import type { LavenderResponse } from './response.ts'

// Eight 50 ms steps carry one gust across the slope in 400 ms.
export const GUST_SAMPLES = 9
const step = .05

export function createWindflowerResponse() {
  return {
    session: -1, horizon: 0, bassGlow: 0, silver: 0, clusters: 0, glint: 0,
    gust: 0, mist: 0, fireflyLift: 0, elapsed: 0,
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
    state.horizon = state.bassGlow = state.silver = state.clusters = state.glint = 0
    state.session = response.session
    state.gust = state.mist = state.fireflyLift = state.elapsed = 0
    state.history.fill(0)
    state.wave.fill(0)
    if (disabled) return
  }

  // The existing reader has already applied gain and qualified each accent.
  const [air, presence, highMid, lowMid, bass, sub] = response.ridges
  const dt = Number.isFinite(delta) ? Math.min(step, Math.max(0, delta)) : 0
  const live = response.fresh
  const gust = 1.55 * lowMid.target + 1.2 * lowMid.accent
  const mid = Math.max(lowMid.target, highMid.target)
  const mist = mid / (.2 + .8 * mid)
  // Bring out short, quiet hats without making loud treble lift every firefly further.
  const high = Math.max(0, Math.max(air.target, presence.target) - .002)
  const treble = high / (.043 + high) + .55 * Math.max(air.accent, presence.accent)

  // Reserve the bright silver for individual hits. Only the dim underlying
  // glow needs smoothing, since the shared pulse already has its own attack.
  state.horizon = smooth(state.horizon, live ? .22 * sub.target : 0, dt, .18, .65)
  state.bassGlow = smooth(state.bassGlow, live ? .15 * bass.target : 0, dt, .18, .65)
  state.silver = state.bassGlow + (live ? .85 * response.lowPulse : 0)
  state.clusters = smooth(state.clusters, live ? clampSignal(2.2 * highMid.target + .8 * highMid.accent) : 0, dt, .045, .19)
  state.glint = smooth(state.glint, live ? clampSignal(treble) : 0, dt, .025, .11)
  moveGust(state, live ? clampSignal(gust) : 0, dt)
  state.mist = smooth(state.mist, live ? mist : 0, dt, .4, .8)
  state.fireflyLift = smooth(state.fireflyLift, live ? clampSignal(treble) : 0, dt, .045, .32)
}

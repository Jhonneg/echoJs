import { clampSignal, smooth } from '../../audio/signal.ts'
import type { LavenderResponse } from './response.ts'

// Eight 50 ms steps carry one gust across the slope in 400 ms.
export const GUST_SAMPLES = 9
const step = .05

export function createWindflowerResponse() {
  return {
    session: -1, gust: 0, mist: 0, pollen: 0, elapsed: 0,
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
  if (disabled || state.session !== response.session) {
    state.session = response.session
    state.gust = state.mist = state.pollen = state.elapsed = 0
    state.history.fill(0)
    state.wave.fill(0)
    if (disabled || !response.fresh) return
  }

  // The existing reader has already applied gain and qualified each accent.
  const [air, presence, highMid, lowMid, bass, sub] = response.ridges
  const dt = Number.isFinite(delta) ? Math.min(step, Math.max(0, delta)) : 0
  const gust = .88 * Math.max(bass.target, sub.target) + 1.6 * Math.max(bass.accent, sub.accent)
  const mid = Math.max(lowMid.target, highMid.target)
  const mist = mid / (.2 + .8 * mid)
  // Bring out short, quiet hats without making loud treble lift every grain further.
  const high = Math.max(0, Math.max(air.target, presence.target) - .002)
  const pollen = high / (.043 + high) + .55 * Math.max(air.accent, presence.accent)

  moveGust(state, response.fresh ? clampSignal(gust) : 0, dt)
  state.mist = smooth(state.mist, response.fresh ? mist : 0, dt, .4, .8)
  state.pollen = smooth(state.pollen, response.fresh ? clampSignal(pollen) : 0, dt, .045, .32)
}

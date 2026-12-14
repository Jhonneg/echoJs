import { clampSignal } from '../../audio/signal.ts'
import { musicFeaturesFresh, type MusicFeaturesV1 } from '../../audio/musicFeatures.ts'

// Crimson's constellations draw one line per beat. Each low-band onset (kick or bass hit) snaps
// the next line in, figure after figure; the 16 lines take four bars of four beats. A complete
// sky holds for one more bar, pulsing on each beat, then clears and starts over. A drop
// completes everything at once. After a few quiet seconds the lines fade out and reset. Reduced
// motion, zero reactivity and stale or paused input draw nothing.
export const CONSTELLATION_BEATS = {
  debounce: 0.18, // s; a kick and its bass note often both trigger, so count one hit
  draw: 0.12, // s for a line to draw along its length
  hold: 4, // beats a complete sky holds before starting over
  leave: 0.5, // s for the previous sky to fade when starting over
  pulse: 0.22, // s decay of the per-beat brightening
  silence: 3, // s without hits before the lines fade out
  fadeIn: 0.3, // s
  fadeOut: 1, // s
  fresh: 0.25, // s; older onsets are ignored
}

export function createConstellationBeats() {
  return { session: -1, sequence: 0, target: 0, drawn: 0, held: 0, lastHit: -Infinity, leaving: 0, level: 0, pulse: 0 }
}
export type ConstellationBeats = ReturnType<typeof createConstellationBeats>

export function updateConstellationBeats(state: ConstellationBeats, view: MusicFeaturesV1, now: number, delta: number,
  total: number, reactivity: number, reducedMotion: boolean, dropped: boolean) {
  const dt = Number.isFinite(delta) ? Math.max(0, Math.min(0.05, delta)) : 0
  const c = CONSTELLATION_BEATS
  if (state.session !== view.session) {
    Object.assign(state, createConstellationBeats(), { session: view.session, sequence: view.sequence })
  }
  const live = clampSignal(reactivity) > 0 && !reducedMotion && musicFeaturesFresh(view, now)
  let hit = false
  for (const event of view.events) {
    if (event.sequence <= state.sequence) continue
    state.sequence = event.sequence
    if (live && event.band === 'low' && now - event.emittedAtSeconds <= c.fresh && now - state.lastHit >= c.debounce) hit = true
  }
  state.sequence = Math.max(state.sequence, view.sequence)
  if (live && dropped) {
    state.target = total
    state.held = 0
    state.lastHit = now
    state.pulse = 1
  } else if (hit) {
    state.lastHit = now
    state.pulse = 1
    if (state.target < total) state.target += 1
    else if (++state.held > c.hold) {
      // Start over: the complete sky fades while the first line draws.
      state.leaving = 1
      state.drawn = 0
      state.target = 1
      state.held = 0
    }
  }
  state.drawn = Math.min(state.target, state.drawn + dt / c.draw)
  state.leaving = Math.max(0, state.leaving - dt / c.leave)
  state.pulse *= Math.exp(-dt / c.pulse)
  const quiet = !live || now - state.lastHit > c.silence
  state.level = quiet ? Math.max(0, state.level - dt / c.fadeOut) : Math.min(1, state.level + dt / c.fadeIn)
  if (quiet && state.level === 0) {
    state.target = state.drawn = state.held = state.leaving = state.pulse = 0
  }
  return state
}

import { clampSignal } from '../../audio/signal.ts'
import { musicFeaturesFresh, type MusicFeaturesV1 } from '../../audio/musicFeatures.ts'
import { CONSTELLATIONS, LINES_PER_FIGURE } from './constellations.ts'

// Four low hits trace a figure and four let it breathe. A drop finishes the
// current figure. Only the previous figure's fading trail overlaps the next.
export const CONSTELLATION_BEATS = {
  debounce: 0.18, // s; a kick and its bass note often both trigger, so count one hit
  step: 0.36, // s between lines; bass notes between two kicks brighten the figure but don't advance it
  draw: 0.18, // s for a line to draw along its length
  hold: 4, // beats before the next figure
  leave: 1.15, // s for the connections to scatter
  pulse: 0.22, // s decay of the per-beat brightening
  silence: 3, // s without hits before the lines fade out
  fadeIn: 0.3, // s
  fadeOut: 1, // s
  fresh: 0.25, // s; older onsets are ignored
}

export function createConstellationBeats() {
  return { session: -1, sequence: 0, figure: 0, target: 0, drawn: 0, held: 0, lastHit: -Infinity, lastStep: -Infinity, leaving: 0, level: 0, pulse: 0 }
}
export type ConstellationBeats = ReturnType<typeof createConstellationBeats>

export function updateConstellationBeats(state: ConstellationBeats, view: MusicFeaturesV1, now: number, delta: number,
  reactivity: number, reducedMotion: boolean, dropped: boolean) {
  const dt = Number.isFinite(delta) ? Math.max(0, Math.min(0.05, delta)) : 0
  const c = CONSTELLATION_BEATS
  const disabled = reducedMotion || !clampSignal(reactivity)
  if (state.session !== view.session || (disabled && state.target > 0)) {
    Object.assign(state, createConstellationBeats(), { session: view.session, sequence: view.sequence })
  }
  if (disabled) {
    state.sequence = view.sequence
    return state
  }
  const live = musicFeaturesFresh(view, now)
  let hit = false
  for (const event of view.events) {
    if (event.sequence <= state.sequence) continue
    state.sequence = event.sequence
    if (live && event.band === 'low' && now - event.emittedAtSeconds <= c.fresh && now - state.lastHit >= c.debounce) hit = true
  }
  state.sequence = Math.max(state.sequence, view.sequence)
  if (live && dropped) {
    state.target = LINES_PER_FIGURE
    state.held = 0
    state.lastHit = state.lastStep = now
    state.pulse = 1
  } else if (hit) {
    state.lastHit = now
    state.pulse = 1
    if (now - state.lastStep >= c.step) {
      state.lastStep = now
      if (state.target < LINES_PER_FIGURE) state.target += 1
      else if (++state.held > c.hold) {
        state.figure = (state.figure + 1) % CONSTELLATIONS.length
        state.leaving = 1
        state.drawn = 0
        state.target = 1
        state.held = 0
      }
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

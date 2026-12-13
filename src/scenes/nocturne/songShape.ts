import { musicFeaturesFresh, type MusicFeaturesV1 } from '../../audio/musicFeatures.ts'
import { createStructure, resetStructure, updateStructure } from '../../audio/music/structure.ts'
import { clampSignal, smooth } from '../../audio/signal.ts'

// Step 4 of the song-structure plan: Nocturne reads builds and drops. A build closes the fog,
// lifts the gate and street glow, quickens the rain and brightens the cyan windows. A drop shows
// only in the air: the gate glow and depth light bloom and the fog clears past its resting
// distance (soft attack, ~2.5 s fade, at least 6 s apart). The neon fixtures keep following the
// music; the owner found any even lift of them at the drop out of place. Manual and
// Reactivity 0 are untouched; reduced motion keeps the slow build response but has no surge.
export const SONG_SHAPE = {
  fogPull: 14, // the fog's far plane comes in by up to this many metres at a full build
  glowLift: 0.18, // added to the gate and street glow level at a full build
  depthLift: 0.15, // added to the blue depth light at a full build
  rainRate: 0.8, // rain falls up to 80% faster at a full build
  windowLift: 0.16, // added to the cyan windows' steady emission at a full build
  surgeGlow: 0.35, // added to the gate and street glow at a full drop
  surgeDepth: 0.2, // added to the blue depth light at a full drop (its cap rises by as much)
  fogClear: 14, // the fog's far plane moves out by up to this many metres at a full drop
  clearAttack: 0.5, // s; the fog clears over about half a second rather than popping
  surgeAttack: 0.04, // s; reaches the surge in about a tenth of a second
}

// The structure thresholds were calibrated on Bloom's kneed six-band levels; feed the same.
const knee = (x: number) => clampSignal(x) / (clampSignal(x) + 0.18)

export function createSongShape() {
  return { session: -1, structure: createStructure(), build: 0, surge: 0, clear: 0 }
}
export type SongShape = ReturnType<typeof createSongShape>

export function updateSongShape(state: SongShape, view: MusicFeaturesV1, deltaSeconds: number, nowSeconds: number,
  reactivity: number, reducedMotion: boolean, manual: boolean) {
  if (state.session !== view.session) {
    resetStructure(state.structure)
    state.session = view.session
    state.build = state.surge = state.clear = 0
  }
  const gain = clampSignal(reactivity)
  const dt = Number.isFinite(deltaSeconds) ? Math.max(0, Math.min(0.05, deltaSeconds)) : 0
  const six = view.energy.six
  // Stale or paused input feeds silence, so the structure settles back on its own timing.
  const live = musicFeaturesFresh(view, nowSeconds) && gain > 0 && !manual
  updateStructure(state.structure, knee(Math.max(six.subBass, six.bass)), knee((six.lowMids + six.highMids) / 2),
    knee((six.presence + six.air) / 2), live, dt, nowSeconds)
  if (manual || gain === 0) {
    state.build = state.surge = state.clear = 0
    return state
  }
  state.build = clampSignal(state.structure.build) * gain
  // The drop envelope jumps on detection; ease into it, then follow its decay.
  const target = reducedMotion ? 0 : clampSignal(state.structure.drop) * gain
  state.surge = target > state.surge ? smooth(state.surge, target, dt, SONG_SHAPE.surgeAttack, 0.001) : target
  state.clear = smooth(state.clear, state.surge, dt, SONG_SHAPE.clearAttack, 0.3)
  return state
}

// Shared with the rain, which runs its own frame loop (as glowActivity is shared with the glow).
export const rainPace = { rate: 1 }
export function rainRate(state: Pick<SongShape, 'build'>) {
  return 1 + SONG_SHAPE.rainRate * clampSignal(state.build)
}

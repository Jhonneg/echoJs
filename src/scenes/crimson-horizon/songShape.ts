import { musicFeaturesFresh, type MusicFeaturesV1 } from '../../audio/musicFeatures.ts'
import { createStructure, resetStructure, updateStructure } from '../../audio/music/structure.ts'
import { clampSignal, smooth } from '../../audio/signal.ts'

// Step 4 of the song-structure plan: Crimson Horizon reads builds and drops. A build strengthens
// the crimson rims on the ridges and floor folds, thickens and warms the haze and widens the
// sun's halo, all slowly. A drop sends one large wave across the valley floor toward the viewer
// and flares the sun's halo and corona (soft attack, eased fade, at least 6 s apart). Walking
// speed never changes. Reactivity 0 and the developer Legacy profile are untouched; reduced
// motion keeps the slow build response but has no wave or flare.
export const SONG_SHAPE = {
  rimLift: 0.5, // added to the mountain rims' strength (0.6 at rest) at a full build
  floorRimLift: 0.25, // added to the valley-floor fold lines (0.3 at rest) at a full build
  surgeRim: 0.5, // share of a full drop flare that also lights the rims
  hazeLift: 0.35, // added to the atmosphere density at a full build
  warmthLift: 0.4, // added to the atmosphere warmth at a full build
  haloLift: 0.3, // added to the sun halo's glow activity at a full build
  surgeGlow: 0.6, // added to the sun halo's glow activity at a full drop
  surgeCorona: 1, // corona ring strength at a full drop
  glowCap: 1.6, // the halo's glow activity never exceeds this
  surgeAttack: 0.04, // s; reaches the flare in about a tenth of a second
  dropWave: 1.4, // strength of the drop's valley wave (bass waves reach 1)
}

// The structure thresholds were calibrated on Bloom's kneed six-band levels; feed the same.
const knee = (x: number) => clampSignal(x) / (clampSignal(x) + 0.18)

export function createSongShape() {
  return { session: -1, structure: createStructure(), ignition: 0, afterglow: 0, front: 1, phase: 0, build: 0, surge: 0,
    // Derived each frame for the shaders; `wave` is non-zero only on the frame a drop lands.
    rim: 0, haze: 0, warmth: 0, glow: 0, corona: 0, wave: 0 }
}
export type SongShape = ReturnType<typeof createSongShape>

export function updateSongShape(state: SongShape, view: MusicFeaturesV1, deltaSeconds: number, nowSeconds: number,
  reactivity: number, reducedMotion: boolean, enabled: boolean) {
  if (state.session !== view.session) {
    resetStructure(state.structure)
    state.session = view.session
    state.front = 1
    state.build = state.surge = 0
    if (view.status !== 'inactive') state.ignition = state.afterglow = 0
  }
  const gain = clampSignal(reactivity)
  const dt = Number.isFinite(deltaSeconds) ? Math.max(0, Math.min(0.05, deltaSeconds)) : 0
  const six = view.energy.six
  // Stale or paused input feeds silence, so the structure settles back on its own timing.
  const live = enabled && musicFeaturesFresh(view, nowSeconds) && gain > 0
  const drops = state.structure.drops
  updateStructure(state.structure, knee(Math.max(six.subBass, six.bass)), knee((six.lowMids + six.highMids) / 2),
    knee((six.presence + six.air) / 2), live, dt, nowSeconds)
  state.wave = 0
  if (!enabled || gain === 0) {
    state.front = 1
    state.ignition = state.afterglow = state.build = state.surge = state.rim = state.haze = state.warmth = state.glow = state.corona = 0
    return state
  }
  state.build = clampSignal(state.structure.build) * gain
  // The drop envelope jumps on detection; ease into it, then follow its decay.
  const target = reducedMotion ? 0 : clampSignal(state.structure.drop) * gain
  state.surge = target > state.surge ? smooth(state.surge, target, dt, SONG_SHAPE.surgeAttack, 0.001) : target
  if (!reducedMotion && state.structure.drops > drops) state.wave = SONG_SHAPE.dropWave * clampSignal(state.structure.drop)
  // The drop wave starts 72 units out. At 30 units/s plus camera travel
  // (24 units/s), it passes the viewer in 1.33 s. Allow soft ends either side.
  if (reducedMotion || !live) state.front = 1
  else if (state.wave > 0) state.front = 0
  else state.front = Math.min(1, state.front + dt / 1.8)
  // A build exposes the outer currents. Hold a full disc briefly even on
  // a softer drop, then let the existing drop decay draw the eclipse back.
  const heat = live ? Math.max(.65 * state.build, Math.min(gain, 3.4 * state.surge)) : 0
  state.ignition = smooth(state.ignition, heat, dt, reducedMotion ? 1.5 : state.surge > 0 ? .18 : .5, 1.2)
  // The valley takes longer to cool than the disc. A build alone leaves no embers.
  state.afterglow = reducedMotion ? 0 : smooth(state.afterglow, live ? Math.min(gain, 2 * state.surge) : 0,
    dt, .85, live ? 4 : 1.2)
  if (!reducedMotion)
    state.phase = (state.phase + dt * (.16 + .28 * state.ignition + .45 * state.surge)) % (2 * Math.PI)
  state.rim = clampSignal(state.build + SONG_SHAPE.surgeRim * state.surge)
  state.haze = SONG_SHAPE.hazeLift * state.build
  state.warmth = SONG_SHAPE.warmthLift * state.build
  state.glow = SONG_SHAPE.haloLift * state.build + SONG_SHAPE.surgeGlow * state.surge
  state.corona = SONG_SHAPE.surgeCorona * state.surge
  return state
}

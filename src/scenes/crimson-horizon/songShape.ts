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
  // Loud sections hold the sun partly open, so a chorus doesn't fall back to the eclipse and songs
  // without a drop still light the valley. The rest of the disc waits for a drop.
  loudSun: 0.45,
  loudLevel: [0.17, 0.26] as const, // overall level where a section starts to count, and counts fully
  loudUp: 2, loudDown: 1, // the hold follows the section over these times (s)
  buildLight: 0.15, // light a full build alone gives the sky and valley (the sun gets 0.65)
}

// The section reading compares a song with itself, so a quiet song ends up "loud" on its own scale.
// Also ask for a real level, read from the short average so a breakdown closes the sun promptly.
function sectionHold(structure: ReturnType<typeof createStructure>) {
  const [low, high] = SONG_SHAPE.loudLevel
  const t = clampSignal((structure.short - low) / (high - low))
  return SONG_SHAPE.loudSun * clampSignal(structure.section) * t * t * (3 - 2 * t)
}

// The structure thresholds were calibrated on Bloom's kneed six-band levels; feed the same.
const knee = (x: number) => clampSignal(x) / (clampSignal(x) + 0.18)

export function createSongShape() {
  return { session: -1, structure: createStructure(), afterglow: 0, front: 1, phase: 0, build: 0, surge: 0,
    // How far the sun is open, how brightly the sky and valley answer it, and that light as it was
    // when the last drop landed (the valley ahead of the drop's sweep keeps it).
    ignition: 0, light: 0, heldLight: 0, hold: 0,
    // Derived each frame for the shaders; `wave` is non-zero only on the frame a drop lands.
    rim: 0, haze: 0, warmth: 0, glow: 0, corona: 0, wave: 0 }
}
export type SongShape = ReturnType<typeof createSongShape>

export function updateSongShape(state: SongShape, view: MusicFeaturesV1, deltaSeconds: number, nowSeconds: number,
  reactivity: number, reducedMotion: boolean, enabled: boolean) {
  if (state.session !== view.session) {
    resetStructure(state.structure, view.song)
    state.session = view.session
    state.front = 1
    state.build = state.surge = 0
    if (view.status !== 'inactive') state.ignition = state.light = state.heldLight = state.hold = state.afterglow = 0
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
    state.ignition = state.light = state.heldLight = state.hold = state.afterglow = state.build = state.surge = state.rim = state.haze = state.warmth = state.glow = state.corona = 0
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
  else if (state.wave > 0) {
    state.front = 0
    state.heldLight = state.light
  }
  else state.front = Math.min(1, state.front + dt / 1.8)
  // A build exposes the outer currents. Hold a full disc briefly even on a softer drop, then let
  // the drop's decay draw the eclipse back, as far as the section's own loudness allows.
  const hold = live ? sectionHold(state.structure) * gain : 0
  state.hold = smooth(state.hold, hold, dt, SONG_SHAPE.loudUp, SONG_SHAPE.loudDown)
  const flare = live ? Math.min(gain, 3.4 * state.surge) : 0
  const attack = reducedMotion ? 1.5 : state.surge > 0 ? .18 : .5
  state.ignition = smooth(state.ignition, live ? Math.max(.65 * state.build, state.hold, flare) : 0, dt, attack, 1.2)
  // A build gives up the loud section's light in the sky and valley, so the drop is what lights them.
  const valley = Math.max(SONG_SHAPE.buildLight * state.build, state.hold * (1 - clampSignal(state.structure.build)), flare)
  state.light = smooth(state.light, live ? valley : 0, dt, attack, 1.2)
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

import { musicFeaturesFresh, type MusicFeaturesV1 } from '../../audio/musicFeatures.ts'
import { createStructure, resetStructure, updateStructure } from '../../audio/music/structure.ts'
import { clampSignal, smooth } from '../../audio/signal.ts'

// Builds draw in fog and lift the windows. Drops open the view and bloom
// around the gate. Individual neon fixtures keep following their bands.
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
  return { session: -1, structure: createStructure(), build: 0, surge: 0, clear: 0, groove: 0, breakdown: 0 }
}
export type SongShape = ReturnType<typeof createSongShape>

export function updateSongShape(state: SongShape, view: MusicFeaturesV1, deltaSeconds: number, nowSeconds: number,
  reactivity: number, reducedMotion: boolean, manual: boolean) {
  if (state.session !== view.session) {
    resetStructure(state.structure)
    state.session = view.session
    state.build = state.surge = state.clear = state.groove = state.breakdown = 0
  }
  const gain = clampSignal(reactivity)
  const dt = Number.isFinite(deltaSeconds) ? Math.max(0, Math.min(0.05, deltaSeconds)) : 0
  const six = view.energy.six
  // Stale or paused input feeds silence, so the structure settles back on its own timing.
  const live = musicFeaturesFresh(view, nowSeconds) && gain > 0 && !manual
  updateStructure(state.structure, knee(Math.max(six.subBass, six.bass)), knee((six.lowMids + six.highMids) / 2),
    knee((six.presence + six.air) / 2), live, dt, nowSeconds)
  if (manual || gain === 0) {
    state.build = state.surge = state.clear = state.groove = state.breakdown = 0
    return state
  }
  state.build = clampSignal(state.structure.build) * gain
  // Activity measures recent onset strength. A loud sustained chord alone
  // cannot drive the chase. Duck it during the build and initial drop.
  const st = state.structure
  const active = clampSignal((view.context.activity - .08) / .5)
  const body = clampSignal((st.section - .24) / .45)
  // Onset activity can linger after a section ends. Release with the music.
  const relativeEnergy = st.energy / Math.max(.01, st.sectionAvg)
  const sustain = clampSignal((relativeEnergy - .67) / .25)
  const targetGroove = live && st.since > 1 ? active * body * sustain * (1 - st.build) * (1 - st.drop) : 0
  state.groove = reducedMotion ? 0 : smooth(state.groove, targetGroove * gain, dt, .65, .38)

  // Compare the current energy with the preceding section. Quiet intros
  // and steady soft songs have no preceding fall and keep the resting look.
  const fall = clampSignal((.78 - relativeEnergy) / .42)
  const retreat = live && st.since > 5 && st.sectionAvg > .08 && !st.gap ? fall * (1 - st.drop) : 0
  state.breakdown = smooth(state.breakdown, retreat * gain, dt, 1.25, .7)
  // The drop envelope jumps on detection; ease into it, then follow its decay.
  const target = reducedMotion ? 0 : clampSignal(state.structure.drop) * gain
  state.surge = target > state.surge ? smooth(state.surge, target, dt, SONG_SHAPE.surgeAttack, 0.001) : target
  state.clear = smooth(state.clear, state.surge, dt, SONG_SHAPE.clearAttack, 0.3)
  return state
}

// Shared with the rain, which runs its own frame loop (as glowActivity is shared with the glow).
export const rainPace = { rate: 1 }
export function rainRate(state: Pick<SongShape, 'build' | 'breakdown'>) {
  return 1 + SONG_SHAPE.rainRate * clampSignal(state.build) - .42 * clampSignal(state.breakdown)
}

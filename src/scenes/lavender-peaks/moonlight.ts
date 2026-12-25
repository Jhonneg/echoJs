import { createStructure, resetStructure, updateStructure, type Structure } from '../../audio/music/structure.ts'
import { clampSignal, smooth, type SixBandValues } from '../../audio/signal.ts'

const holdSeconds = 15
const returnSeconds = 5
const waveSeconds = 3.2
// How much moonlight a full song draws through the closed clouds. The rest waits for the drop.
export const SOFT_LIGHT = .36

export function createMoonlight() {
  return {
    song: createStructure(), pending: false, bassTime: 0, holdUntil: 0,
    build: 0, opening: 0, valley: 0, meadow: 0, wave: 1, soft: 0,
  }
}
type Moonlight = ReturnType<typeof createMoonlight>

// The sky starts exposing the disc above .01. Fade the lingering valley
// and meadow light back to zero as the cloud banks meet.
export function moonVisibility(opening: number) {
  const t = clampSignal((opening - .01) / .49)
  return t * t * (3 - 2 * t)
}

// Light through the clouds and light from the open sky, without a dip as one takes over.
export function combineLight(open: number, soft: number) {
  return open + (1 - open) * soft
}

export function resetMoonlight(light: Moonlight, fade: boolean, song?: Readonly<Structure>) {
  resetStructure(light.song, song)
  light.pending = false
  light.bassTime = light.holdUntil = 0
  // Pausing ends the analysis session. Cancel the trigger immediately,
  // but let the sky close naturally instead of cutting to darkness.
  if (!fade) {
    light.build = light.opening = light.valley = light.meadow = light.soft = 0
    light.wave = 1
  }
}

// Use the same soft knee as the shared song detector's calibration. Apply
// reactivity to the lighting only so it doesn't change what counts as a drop.
function knee(value: number) {
  const energy = clampSignal(value)
  return energy / (energy + .18)
}

export function updateMoonlight(light: Moonlight, six: Readonly<SixBandValues>,
  live: boolean, gain: number, dt: number, now: number, intensity = 0) {
  const song = light.song
  const drops = song.drops
  const bass = knee(Math.max(six.bass, six.subBass))
  updateStructure(song, bass, knee((six.lowMids + six.highMids) / 2),
    knee((six.presence + six.air) / 2), live, dt, now)

  // One wave per confirmed drop. Let an in-flight wave fade with the
  // closing landscape on pause. A value of one leaves the scene unlit by it.
  light.wave = Math.min(1, light.wave + dt / waveSeconds)
  // A single hard kick can cross the song detector's threshold. Listen for
  // continuing or returning bass after that transient before moving the clouds.
  if (song.drops !== drops) {
    light.pending = true
    light.bassTime = 0
  }
  const age = now - song.lastDrop
  if (!live || age > 1) light.pending = false
  if (light.pending && age > .25 && bass > song.bassRef + .04) {
    light.bassTime += dt
    if (light.bassTime >= .09) {
      light.pending = false
      light.holdUntil = now + holdSeconds
      light.wave = 0
    }
  }
  // The song detector already tolerates short musical rests.
  const playing = live && song.since > 0
  if (!playing) light.holdUntil = 0
  const building = playing && now >= light.holdUntil ? Math.min(1, song.build * 1.45) : 0
  light.build = smooth(light.build, building * gain, dt, .24, .65)
  if (light.holdUntil && now >= light.holdUntil) {
    // Ease the banks together on the clock so the return has a definite end.
    const t = clampSignal((now - light.holdUntil) / returnSeconds)
    light.opening = gain * (1 - t * t * (3 - 2 * t))
    if (t === 1) light.holdUntil = 0
  } else {
    light.opening = smooth(light.opening, light.holdUntil ? gain : 0, dt, .46, .54)
  }
  // The song's slow intensity, so a calm song glows and never flickers. Quiet songs sit near .1
  // and full ones above .4, so the curve rises early.
  const fullness = live ? clampSignal(intensity) : 0
  light.soft = smooth(light.soft, SOFT_LIGHT * gain * fullness * 1.1 / (.1 + fullness), dt, 1.8, 2.6)
  if (!live && light.soft < .0001) light.soft = 0
  light.valley = smooth(light.valley, light.opening, dt, .28, playing ? .7 : .4)
  light.meadow = smooth(light.meadow, light.valley, dt, .42, playing ? .7 : .4)
}

import { createStructure, resetStructure, updateStructure } from '../../audio/music/structure.ts'
import { clampSignal, smooth, type SixBandValues } from '../../audio/signal.ts'

export function createMoonlight() {
  return {
    song: createStructure(), pending: false, bassTime: 0, hold: 0,
    build: 0, opening: 0, valley: 0, meadow: 0,
  }
}
type Moonlight = ReturnType<typeof createMoonlight>

export function resetMoonlight(light: Moonlight, fade: boolean) {
  resetStructure(light.song)
  light.pending = false
  light.bassTime = light.hold = 0
  // Pausing ends the analysis session. Cancel the trigger immediately,
  // but let the sky close naturally instead of cutting to darkness.
  if (!fade) light.build = light.opening = light.valley = light.meadow = 0
}

// Use the same soft knee as the shared song detector's calibration. Apply
// reactivity to the lighting only so it doesn't change what counts as a drop.
function knee(value: number) {
  const energy = clampSignal(value)
  return energy / (energy + .18)
}

export function updateMoonlight(light: Moonlight, six: Readonly<SixBandValues>,
  live: boolean, gain: number, dt: number, now: number) {
  const song = light.song
  const drops = song.drops
  const bass = knee(Math.max(six.bass, six.subBass))
  updateStructure(song, bass, knee((six.lowMids + six.highMids) / 2),
    knee((six.presence + six.air) / 2), live, dt, now)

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
      light.hold = 3.4
    }
  }
  const playing = live && song.since > 0 && song.gap < .4
  light.hold = playing ? Math.max(0, light.hold - dt) : 0
  const building = playing && !light.hold ? Math.min(1, song.build * 1.45) : 0
  light.build = smooth(light.build, building * gain, dt, .24, .65)
  light.opening = smooth(light.opening, light.hold > 0 ? gain : 0, dt, .46, playing ? .98 : .54)
  light.valley = smooth(light.valley, light.opening, dt, .28, playing ? .7 : .4)
  light.meadow = smooth(light.meadow, light.valley, dt, .42, playing ? .7 : .4)
}

// The song's shape in the bay. A build draws the tide out and sharpens the planet in the wet sand,
// a drop sends one wave in and lifts the planet into the sky, and it stays there while the song is
// loud. Pure and testable; it reads the song structure that the meteors already keep.
import type { Structure } from '../../audio/music/structure.ts'

export const STORY = {
  hint: .3, // how much of the planet the water shows while music plays
  build: [.06, .42] as const, // real songs often read builds below .3
  // Many songs drop the bass before a drop and read no build at all. Once a song has had real
  // bass, going without it for this long draws the tide out too.
  noBass: { share: .35, heard: .3, energy: .06, after: 2.5 },
  held: .8, ebb: .25, // the reflection and the tide while the planet is in the sky
  waveFrom: -32, waveTo: 2, waveTime: 3.2, // metres and seconds; slows down all the way in
  // Seconds between waves, longer while an earlier drop still holds the planet up.
  waveRest: 30, waveRestUp: 60,
  hold: 8, // the planet stays at least this long after a drop
  loud: .62, quietFor: 1.2, // then it leaves once the section has been quieter than this for a while
  // Without a drop, a long loud section lifts it slowly, for a limited visit.
  slow: { section: .75, for: 20, heard: 45, stay: 45, rest: 45 },
  grace: .5, // a late analysis frame is not a pause
}

export function createBayStory() {
  return {
    // The planet in the sky, the planet in the water and how far the tide is out, 0 to 1.
    bay: new Float32Array(3),
    // The crest's place (metres from the waterline, negative out at sea) and its height.
    wave: new Float32Array([STORY.waveFrom, 0]),
    speed: new Float64Array(3), // of the three values in bay
    presence: 0, // follows Reactivity, so changing it mid-wave doesn't cut the wave off
    drops: -1, waveAge: Infinity, sinceWave: Infinity,
    up: false, slow: false, upFor: 0, sinceDrop: Infinity, sinceUp: Infinity,
    quiet: 0, noBass: 0, hadBass: false, loudFor: 0, heard: 0, missing: Infinity,
  }
}
export type BayStory = ReturnType<typeof createBayStory>

/** Back to the resting bay at once, for reduced motion. */
export function resetBayStory(story: BayStory) {
  const { bay, wave, speed } = story
  Object.assign(story, createBayStory(), { bay, wave, speed })
  bay.fill(0)
  speed.fill(0)
  wave[0] = STORY.waveFrom
  wave[1] = 0
}

const clamp = (v: number) => (Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0)
const smooth = (from: number, to: number, v: number) => { const k = clamp((v - from) / (to - from)); return k * k * (3 - 2 * k) }

// Exact critically damped spring for one frame. It starts and stops without a visible corner.
// About 95% of the way takes 4.7 / rate seconds.
function glide(story: BayStory, i: number, target: number, up: number, down: number, dt: number) {
  const { bay, speed } = story, from = bay[i] - target, rate = from < 0 ? up : down
  const push = speed[i] + rate * from, fade = Math.exp(-rate * dt)
  const next = target + (from + push * dt) * fade
  speed[i] = (speed[i] - rate * push * dt) * fade
  if (next <= 0 || next >= 1) speed[i] = 0
  bay[i] = clamp(next)
  if (!target && bay[i] < 5e-4 && Math.abs(speed[i]) < 2e-3) bay[i] = speed[i] = 0
}

export function updateBayStory(story: BayStory, song: Readonly<Structure>, live: boolean, _now: number, dt: number, gain: number) {
  const s = story, S = STORY, amount = clamp(gain)
  const step = Number.isFinite(dt) ? Math.min(.1, Math.max(0, dt)) : 0
  s.missing = live && amount ? 0 : s.missing + step
  const playing = amount > 0 && s.missing < S.grace && song.since > 0
  const section = clamp(song.section), build = clamp(song.build)

  s.waveAge += step
  s.sinceWave += step
  s.sinceDrop += step
  if (s.up) s.upFor += step
  else s.sinceUp += step
  s.heard = playing ? s.heard + step : 0
  s.hadBass = playing && (s.hadBass || song.bassFast >= S.noBass.heard)
  const bassGone = s.hadBass && song.bassFast < S.noBass.share * song.bassPeak && song.energy > S.noBass.energy
  s.noBass = bassGone ? s.noBass + step : 0
  s.loudFor = playing && section >= S.slow.section ? s.loudFor + step : 0
  s.quiet = playing && section < S.loud ? s.quiet + step : 0

  // The count restarts with every new source, so only a rise is a drop.
  const drop = playing && live && s.drops >= 0 && song.drops > s.drops
  s.drops = song.drops
  if (drop) {
    if (s.sinceWave >= (s.up && !s.slow ? S.waveRestUp : S.waveRest)) s.waveAge = s.sinceWave = 0
    if (!s.up) s.upFor = 0
    s.up = true
    s.slow = false
    s.sinceDrop = 0
  } else if (!s.up && s.loudFor >= S.slow.for && s.heard >= S.slow.heard && s.sinceUp >= S.slow.rest && build < S.build[0]) {
    s.up = s.slow = true
    s.upFor = 0
  }
  const over = s.slow ? s.upFor >= S.slow.stay || s.quiet >= S.quietFor : s.sinceDrop >= S.hold && s.quiet >= S.quietFor
  if (s.up && (!playing || over)) {
    s.up = false
    s.sinceUp = 0
  }

  // The build's reading fades slowly, so let go of it as the wave comes in.
  const ready = !playing || s.sinceDrop < S.waveTime ? 0 : s.noBass >= S.noBass.after ? 1 : smooth(S.build[0], S.build[1], build)
  const water = playing ? Math.max(S.hint, ready, s.up ? S.held : 0) : 0
  glide(s, 0, s.up ? amount : 0, s.slow ? .9 : 3.6, 1, step)
  glide(s, 1, water * amount, 2, .8, step)
  glide(s, 2, Math.max(ready, s.up ? S.ebb : 0) * amount, 2, 2.2, step)

  s.presence += (amount - s.presence) * -Math.expm1(-step / .5)
  if (Math.abs(s.presence - amount) < 1e-4) s.presence = amount
  const k = s.waveAge / S.waveTime
  if (k < 1) {
    s.wave[0] = S.waveFrom + (S.waveTo - S.waveFrom) * (1 - (1 - k) ** 2)
    s.wave[1] = s.presence * smooth(0, .22, k) * (1 - smooth(.55, 1, k))
  } else {
    s.wave[0] = S.waveFrom
    s.wave[1] = 0
  }
}

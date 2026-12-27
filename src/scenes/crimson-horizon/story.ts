// What the song does to the valley. A build darkens the sky and works the ground loose, a drop sends
// light down the valley that sets the sun on fire and lifts the slabs, and it all sinks back and
// cools once the song settles. Pure and testable; it reads the song structure in songShape.ts.
import type { Structure } from '../../audio/music/structure.ts'
import type { MusicFeaturesV1 } from '../../audio/musicFeatures.ts'
import { crimsonLowAccentDrive } from './response.ts'
import { SONG_SHAPE } from './songShape.ts'

export const STORY = {
  build: [.02, .5] as const, chargeUp: .22, chargeDown: .5,
  // The light starts this far ahead and ends behind the viewer. Lengths in metres, times in seconds.
  reach: 190, behind: 25, sweep: 1.05,
  hold: 7, // the ground stays open at least this long after a drop
  loud: .62, quietFor: 2.5, // then it settles once the section has been quieter than this for a while
  // A song that drops its bass is settling, even while the rest plays on.
  noBass: { share: .62, after: 3 },
  // Breaking the ground is meant to be rare, and songs can drop every few seconds. After closing it
  // rests, for less long when a clear build led to the drop. Early in a song a drop is usually just
  // the beat coming in, so it needs a build too. `build` is how far the ground was worked loose.
  rest: { plain: 60, built: 30 }, early: 20, clear: { build: .5, within: 2.5 },
  wave: 30, // light runs down open ground again at most this often
  // Without a drop, a long loud section opens the ground gently, for a limited visit.
  slow: { section: .75, for: 14, heard: 35, sweep: 4.5, stay: 60, rest: 60 },
  grace: .6, // a late analysis frame is not a pause
  // Seconds from closed to open and back.
  opens: 1.1, closes: 4.6, tornFades: 4.6, pitFills: 4.2, catches: 1.05, cools: 5,
  runs: 6, // kicks remembered at once
}
/** Far enough away to be out of the valley in either direction. */
export const FAR = 1e6
export interface Kick { at: number, from: number, power: number }

export function createStory() {
  return {
    // 0 to 1: how far a build has got, how open the sky is, whether the ground is broken, how deep
    // it lies below the slabs, and how much of the sun is on fire.
    charge: 0, open: 0, torn: 0, pit: 0, burn: 0,
    front: FAR, // everything beyond this many metres has come loose
    wave: FAR, waveLevel: 0, // the light on its way down the valley, once for every drop
    up: false, slow: false, presence: 0,
    kicks: [] as Kick[], mids: [0, 0, 0] as [number, number, number], high: 0, treble: 0, dust: 0, shake: 0, clock: 0,
    // Straight-line progress behind the eased values above.
    line: { open: 0, torn: 0, pit: 0, burn: 0 },
    session: -1, sequence: 0, group: 0, drops: -1, time: 0,
    sweepFrom: 0, sweepAge: Infinity, sweepTime: STORY.sweep, sinceDrop: Infinity, sinceBuild: Infinity, sinceWave: Infinity, upFor: 0, sinceUp: Infinity,
    loudFor: 0, quiet: 0, noBass: 0, heard: 0, missing: Infinity,
  }
}
export type Story = ReturnType<typeof createStory>

const clamp = (v: number) => (Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0)
export const ease = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
const toward = (v: number, target: number, up: number, down: number, dt: number) => v < target ? Math.min(target, v + dt / up) : Math.max(target, v - dt / down)
const follow = (v: number, target: number, up: number, down: number, dt: number) => { const next = v + (target - v) * -Math.expm1(-dt / (target > v ? up : down)); return !target && next < 1e-4 ? 0 : next }

/** `distance` is metres travelled, `hold` how strongly a loud section holds the sun (songShape.ts). */
export function updateStory(s: Story, song: Readonly<Structure>, view: MusicFeaturesV1, live: boolean, now: number, dt: number, distance: number, hold: number, gain: number, still: boolean) {
  const S = STORY, amount = clamp(gain), step = Number.isFinite(dt) ? Math.min(.1, Math.max(0, dt)) : 0
  if (s.session !== view.session) { s.session = view.session; s.sequence = view.sequence; s.drops = -1; s.kicks.length = 0; s.heard = s.loudFor = 0; s.sinceUp = s.sinceBuild = Infinity }
  if (still) {
    // One still view. The sun and its light follow the loudness of the section over several seconds.
    const { line, session, sequence, time, drops } = s, burn = follow(s.burn, live ? amount * clamp(1.7 * hold) : 0, 3, 4, step)
    Object.assign(s, createStory(), { line, session, sequence: Math.max(sequence, view.sequence), time, drops, burn, open: .7 * burn, front: -FAR })
    line.open = line.torn = line.pit = line.burn = 0
    return s
  }
  if (s.front === -FAR && !s.torn && !s.up) s.front = FAR
  s.time += step
  s.missing = live && amount ? 0 : s.missing + step
  const playing = amount > 0 && s.missing < S.grace && song.since > 0, section = clamp(song.section), build = clamp(song.build)
  s.sinceDrop += step; s.sinceWave += step
  s.sinceBuild = amount && s.charge >= S.clear.build * amount ? 0 : s.sinceBuild + step
  if (s.up) s.upFor += step
  else s.sinceUp += step
  s.heard = playing ? s.heard + step : 0
  s.loudFor = playing && section >= S.slow.section ? s.loudFor + step : 0
  s.quiet = playing && section < S.loud ? s.quiet + step : 0
  s.noBass = playing && song.bassFast < S.noBass.share * song.bassPeak ? s.noBass + step : 0

  // The count restarts with every new source, so only a rise is a drop.
  const drop = playing && live && s.drops >= 0 && song.drops > s.drops
  s.drops = song.drops
  const start = (slow: boolean) => {
    // Closed ground comes loose as the light passes. Ground that is already open stays as it is.
    if (s.line.torn < .02) { s.front = distance + S.reach; s.line.torn = s.line.pit = 1 }
    if (s.front === distance + S.reach || s.sinceWave >= S.wave) { s.sweepFrom = distance; s.sweepAge = s.sinceWave = 0; s.sweepTime = slow ? S.slow.sweep : S.sweep; s.shake = slow ? 0 : 1 }
    if (!s.up) s.upFor = 0
    s.up = true; s.slow = slow
  }
  const built = s.sinceBuild <= S.clear.within, mayOpen = s.sinceUp >= (built ? S.rest.built : S.rest.plain) && (built || s.heard >= S.early)
  if (drop && (s.up || mayOpen)) { start(false); s.sinceDrop = 0 }
  else if (!s.up && s.loudFor >= S.slow.for && s.heard >= S.slow.heard && s.sinceUp >= S.slow.rest && build < S.build[1] / 2) start(true)
  const calmer = s.quiet >= S.quietFor || s.noBass >= S.noBass.after
  if (s.up && (!playing || (s.slow ? calmer || s.upFor >= S.slow.stay : s.sinceDrop >= S.hold && calmer))) { s.up = false; s.sinceUp = 0 }

  s.sweepAge += step
  const k = Math.min(1, s.sweepAge / s.sweepTime), place = s.sweepFrom + S.reach - (S.reach + S.behind) * k
  s.waveLevel = k < 1 ? (s.slow ? .35 : 1) * ease(0, .12, k) * (1 - ease(.8, 1, k)) : 0
  s.wave = k < 1 ? place : -FAR
  if (s.front > -FAR && s.front < FAR) s.front = k < 1 ? Math.min(s.front, place) : -FAR

  s.presence = toward(s.presence, amount, .5, .5, step)
  const p = s.presence, gentle = s.slow ? 3.4 : 1, line = s.line
  line.open = toward(line.open, s.up ? 1 : 0, S.opens * gentle, S.closes, step)
  line.torn = toward(line.torn, s.up ? 1 : 0, 1, S.tornFades, step)
  line.pit = toward(line.pit, s.up ? 1 : 0, 1, S.pitFills, step)
  line.burn = toward(line.burn, s.up ? 1 : 0, S.catches * gentle, S.cools, step)
  if (!s.up && !line.torn && !line.pit) s.front = FAR
  s.charge = follow(s.charge, playing && !s.up ? ease(S.build[0], S.build[1], build) * amount * (s.sinceUp >= S.rest.built ? 1 : .3) : 0, S.chargeUp, s.up ? .15 : S.chargeDown, step)
  s.open = ease(0, 1, line.open) * p
  s.torn = ease(0, 1, line.torn) * p
  s.pit = ease(0, 1, line.pit)
  // Loud music already warms the rim of the dark sun, and a build warms it further.
  s.burn = Math.max(ease(0, 1, line.burn) * p, .16 * s.charge ** 2, .24 * clamp(hold / SONG_SHAPE.loudSun))

  for (const event of view.events) {
    if (event.sequence <= s.sequence) continue
    s.sequence = event.sequence
    if (!live || !amount || now - event.emittedAtSeconds > .25) continue
    if (event.band === 'low') { s.kicks.push({ at: s.time, from: distance, power: crimsonLowAccentDrive(event.strength) * amount }); if (s.kicks.length > S.runs) s.kicks.shift() }
    // Middle notes take turns to light a third of the slabs.
    if (event.band === 'mid') { s.mids[s.group] = Math.max(s.mids[s.group], (.5 + .5 * clamp(event.strength)) * amount); s.group = (s.group + 1) % 3 }
    if (event.band === 'high') s.high = Math.max(s.high, (.4 + .6 * clamp(event.strength)) * amount)
  }
  s.sequence = Math.max(s.sequence, view.sequence)
  while (s.kicks.length && s.time - s.kicks[0].at > 2.5) s.kicks.shift()
  for (let i = 0; i < 3; i++) s.mids[i] = follow(s.mids[i], 0, 1, .38, step)
  s.high = follow(s.high, 0, 1, .14, step)
  s.shake = follow(s.shake, 0, 1, .35, step)
  s.treble = follow(s.treble, playing ? Math.min(1, (view.energy.six.presence + view.energy.six.air) * 4) * amount : 0, .12, .12, step)
  s.dust = follow(s.dust, Math.max(playing ? .12 * amount : 0, .1 * amount + .55 * s.charge, s.up ? p : 0), .15, 1.6, step)
  s.clock = (s.clock + step * (.35 + .9 * s.charge + .75 * s.open + .5 * s.treble)) % 1000
  return s
}

/** How hard the kicks press on something `z` metres along the valley. The push travels ahead of the viewer. */
export function dip(s: Story, z: number, distance: number) {
  let sum = 0
  for (const kick of s.kicks) { const t = s.time - kick.at - Math.max(0, z - distance) / 260; if (t > 0) sum += kick.power * Math.min(1, t / .05) * Math.exp(-t / .17) }
  return Math.min(1.2, sum)
}
/** Light running along the cracks towards the sun: where it is, and how bright. */
export function runOf(s: Story, i: number) {
  const kick = s.kicks[i]
  if (!kick) return [-FAR, 0] as const
  const t = s.time - kick.at
  return [kick.from + 4 + 150 * t, kick.power * Math.min(1, t / .06) * Math.exp(-t / .55) * (1 - .6 * s.open)] as const
}

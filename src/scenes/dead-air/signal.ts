// Dead Air's music response: one reading of the shared analysis per frame. It decides what the
// set is doing (static, tuning in, a programme, switching off) and gives every programme the
// same instruments, so a sound keeps its job on every channel: bass moves the big thing, mids
// move shapes and colours, treble adds sparks. Pure and testable (no three.js, no canvas).
import { createStructure, resetStructure, updateStructure } from '../../audio/music/structure.ts'
import { musicFeaturesFresh, type MusicFeaturesV1 } from '../../audio/musicFeatures.ts'

// Drawn on a canvas, or made by a shader. The order is the one a viewer clicks through.
export const drawn = ['commercial', 'rave', 'shapes', 'arcade', 'dj', 'tunnel', 'weather', 'rocks', 'news', 'deepsea', 'midnight', 'testcard'] as const
export const shaded = ['kaleidoscope'] as const
export type Drawn = typeof drawn[number]
export type Shaded = typeof shaded[number]
export type Programme = Drawn | Shaded
export const programmes: readonly Programme[] = ['commercial', 'rave', 'news', 'arcade', 'kaleidoscope', 'dj', 'shapes', 'deepsea', 'tunnel', 'rocks', 'weather', 'midnight', 'testcard']
export type Channel = 'static' | Programme
// What suits a loud part and a calm one. Each list is worked through in turn.
export const loudShows: readonly Programme[] = ['rave', 'commercial', 'dj', 'news', 'arcade', 'kaleidoscope', 'shapes', 'tunnel', 'rocks', 'weather']
export const calmShows: readonly Programme[] = ['midnight', 'deepsea', 'news', 'testcard', 'kaleidoscope', 'weather']
// How one programme gives way to the next.
export const cuts = ['static', 'rewind', 'smear', 'zoom'] as const
const cutTimes = [.2, .62, .42, .4]

export const TIMES = {
  tune: 1.5,          // the picture rolls into place when a song starts
  off: 1.1,           // and collapses to a dot when it ends
  paused: .4, silent: 1.7, // how long without sound before it switches off (a gap in a song is shorter)
  stay: 18, longest: 23,   // a programme lasts this long; the change waits for a bass hit
  settle: 6,          // no ordinary change sooner than this
  flickSlow: 3.6, flickFast: .9, // changes through a build, never faster than about one a second
  spillEvery: 14,     // the picture leaves the screen on a drop, but not on every one
  pulse: .34,         // room light pulses stay under three a second
}

const clamp = (v: number) => Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0
const knee = (v: number) => clamp(v) / (clamp(v) + .18)
const ease = (from: number, to: number, dt: number, rise: number, fall: number) => {
  const next = from + (to - from) * (1 - Math.exp(-dt / (to > from ? rise : fall)))
  return next < 1e-4 && !to ? 0 : next
}

export function createSignal(start = 0) {
  return {
    session: -1, sequence: 0, song: createStructure(), drops: 0,
    // Instruments, all 0–1. Hits jump up and fade; `beats`, `claps` and `ticks` count them.
    kick: 0, snare: 0, hat: 0, beats: 0, claps: 0, ticks: 0,
    bass: 0, mid: 0, high: 0, level: 0, bands: [0, 0, 0, 0, 0, 0],
    build: 0, energy: 0, drop: 0,
    strain: 0,          // how badly a build-up is breaking the signal
    clock: 0,           // runs faster as the song gets bigger
    // The set.
    phase: 'static' as 'static' | 'tuning' | 'on' | 'off', phaseAge: 99, quiet: Infinity,
    channel: 'static' as Channel, age: 0, visits: { loud: start, calm: start }, loud: false, wants: false,
    cut: 0, cutKind: 0, changes: 0, // falls from 1 to 0 as a change passes, in one of the ways above
    pulse: 0, sincePulse: Infinity, // room light on the beat
    spill: 0, spillAge: Infinity, sinceSpill: Infinity,
  }
}
export type Signal = ReturnType<typeof createSignal>

function change(s: Signal, to: Channel) {
  const from = s.channel
  s.channel = to
  s.age = 0
  s.wants = false
  s.cut = 1
  s.changes++
  // A build-up, or static on either side, always cuts through static.
  s.cutKind = s.strain > .1 || from === 'static' || to === 'static' ? 0 : s.changes % cuts.length
}
function nextShow(s: Signal): Programme {
  const shows = s.loud ? loudShows : calmShows, key = s.loud ? 'loud' : 'calm'
  let show = shows[s.visits[key]++ % shows.length]
  if (show === s.channel) show = shows[s.visits[key]++ % shows.length]
  return show
}

// The viewer pressed the television. Static comes round too while nothing is playing.
export function pressTelevision(s: Signal) {
  const all: readonly Channel[] = s.phase === 'static' ? ['static', ...programmes] : programmes
  change(s, all[(all.indexOf(s.channel) + 1) % all.length])
}

export function updateSignal(s: Signal, view: MusicFeaturesV1, now: number, delta: number, reactivity: number, reduced: boolean) {
  const dt = Number.isFinite(delta) ? Math.min(.1, Math.max(0, delta)) : 0
  const gain = reduced ? 0 : clamp(reactivity), live = gain > 0 && musicFeaturesFresh(view, now)
  if (view.session !== s.session || view.sequence < s.sequence) {
    resetStructure(s.song, view.song)
    s.session = view.session
    s.sequence = view.sequence
    s.drops = 0
  }

  // Levels.
  const six = view.energy.six, raw = [six.subBass, six.bass, six.lowMids, six.highMids, six.presence, six.air]
  const at = (v: number) => live ? knee(v) * gain : 0
  const bass = at(Math.max(raw[0], raw[1])), mid = at(Math.min(1, 1.7 * Math.max(raw[2], raw[3]))), high = at(Math.min(1, 1.7 * Math.max(raw[4], raw[5])))
  s.bass = ease(s.bass, bass, dt, .035, .2)
  s.mid = ease(s.mid, mid, dt, .05, .26)
  s.high = ease(s.high, high, dt, .03, .16)
  s.level = ease(s.level, Math.max(bass, mid, high) * .6 + (bass + mid + high) * .4 / 3, dt, .06, .4)
  raw.forEach((v, i) => { s.bands[i] = ease(s.bands[i], at(Math.min(1, v * (1 + .3 * i))), dt, .03, .2) })

  // Hits. Old ones are never replayed.
  s.kick *= Math.exp(-dt / .17)
  s.snare *= Math.exp(-dt / .2)
  s.hat *= Math.exp(-dt / .11)
  s.pulse *= Math.exp(-dt / .24)
  s.sincePulse += dt
  let landed = false
  if (live) for (const hit of view.events) {
    if (hit.session !== view.session || hit.sequence <= s.sequence) continue
    const age = view.updatedAtSeconds - hit.emittedAtSeconds
    if (!(age >= 0 && age <= .25)) continue
    const strength = clamp(.35 + 1.5 * clamp(hit.strength)) * gain
    if (hit.band === 'low') {
      s.kick = Math.max(s.kick, strength)
      s.beats++
      landed = true
      if (s.sincePulse >= TIMES.pulse) { s.pulse = strength; s.sincePulse = 0 }
    } else if (hit.band === 'mid') { s.snare = Math.max(s.snare, strength); s.claps++ }
    else { s.hat = Math.max(s.hat, strength); s.ticks++ }
  }
  s.sequence = Math.max(s.sequence, view.sequence)

  // The shape of the song.
  const song = s.song
  updateStructure(song, knee(Math.max(raw[0], raw[1])), knee((raw[2] + raw[3]) / 2), knee((raw[4] + raw[5]) / 2), live, dt, now)
  const dropped = song.drops !== s.drops
  s.drops = song.drops
  s.build = ease(s.build, live && !song.gap ? song.build * gain : 0, dt, .5, .3)
  s.strain = clamp((s.build - .1) / .4)
  s.energy = ease(s.energy, live ? song.section * gain : 0, dt, 1.4, 1.8)
  s.drop = ease(s.drop, live ? song.drop * gain : 0, dt, .06, .5)
  s.clock += dt * (.22 + .8 * s.level + 1.3 * s.build + .7 * s.energy)

  // The set itself.
  s.quiet = live && Math.max(...raw) > .012 ? 0 : s.quiet + dt
  s.phaseAge += dt
  s.age += dt
  s.cut = Math.max(0, s.cut - dt / cutTimes[s.cutKind])
  const playing = s.quiet === 0, over = s.quiet > (live ? TIMES.silent : TIMES.paused)
  if (!gain && s.phase !== 'static') {
    s.phase = 'static'
    s.channel = 'static'
  } else if ((s.phase === 'static' || s.phase === 'off') && playing) {
    // A song that opens quietly gets a calm programme.
    s.loud = song.section > .5
    s.phase = 'tuning'
    s.phaseAge = 0
    if (s.channel === 'static') change(s, nextShow(s))
  } else if (s.phase === 'tuning' && s.phaseAge >= TIMES.tune) s.phase = 'on'
  if ((s.phase === 'tuning' || s.phase === 'on') && over) {
    s.phase = 'off'
    s.phaseAge = 0
  } else if (s.phase === 'off' && s.phaseAge >= TIMES.off) {
    s.phase = 'static'
    s.phaseAge = 0
    s.channel = 'static'
    s.cut = 0
  }

  s.spillAge += dt
  s.sinceSpill += dt
  if (s.phase === 'on') {
    if (dropped) {
      s.loud = true
      // A drop never lands on a quiet programme, even one that has only just come on.
      if (s.age > (loudShows.includes(s.channel as Programme) ? 1.2 : .5)) change(s, nextShow(s))
      if (s.sinceSpill >= TIMES.spillEvery) { s.spillAge = 0; s.sinceSpill = 0 }
    } else if (s.strain > .1) {
      const wait = TIMES.flickSlow + (TIMES.flickFast - TIMES.flickSlow) * s.strain
      if (s.age >= wait) change(s, programmes[(programmes.indexOf(s.channel as Programme) + 1) % programmes.length])
    } else {
      // Loud and calm parts are told apart with a gap between, so the set doesn't dither.
      if (s.loud ? song.section < .42 : song.section > .62) { s.loud = !s.loud; s.wants = true }
      if (s.age > TIMES.stay) s.wants = true
      if (s.wants && s.age > TIMES.settle && (landed || s.age > TIMES.longest)) change(s, nextShow(s))
    }
  }
  // The picture swells out of the screen in half a second and is drawn back in over four.
  const out = s.spillAge
  s.spill = s.phase === 'on' && out < 4.5 ? Math.min(1, out / .5) ** .6 * (1 - Math.max(0, (out - 1.4) / 3.1)) ** 1.5 : ease(s.spill, 0, dt, .2, .2)
}

// What the tube shows of all that.
export function tubeState(s: Signal) {
  const tuning = s.phase === 'tuning' ? clamp(s.phaseAge / TIMES.tune) : 1
  const off = s.phase === 'off' ? clamp(s.phaseAge / TIMES.off) : 0
  const warm = s.phase === 'static' ? clamp(s.phaseAge / .7) : 1
  const burst = s.cutKind ? 0 : s.cut ** 1.4
  return {
    snow: s.channel === 'static' ? 1 : Math.max((1 - tuning) ** 1.5, burst, .3 * s.strain ** 2),
    roll: ((1 - tuning) ** 2 * 3) % 1,
    tear: clamp(.8 * (1 - tuning) + .7 * burst + .6 * s.strain ** 1.5 + .12 * s.hat * s.energy),
    off, warm,
  }
}

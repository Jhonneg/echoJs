// The city's music response: one reading of the shared analysis per frame. Each sound has one job.
// Kicks run up the tower edges and through LAIN, snares hand a billboard to the next ad, hats turn
// the rooftop rings and wake single rooms, the melody moves the lit floors, a build climbs the
// towers and a drop rolls out over the city. Pure and testable (no three.js).
import { createStructure, resetStructure, updateStructure } from '../../audio/music/structure.ts'
import { musicFeaturesFresh, type MusicFeaturesV1 } from '../../audio/musicFeatures.ts'
import type { AdMoment } from './adArt.ts'
import { wakes } from './flight.ts'

/** The billboard ads. Each belongs to one of ECHO's landscapes, apart from the cola. */
export const ADS = ['cola', 'bloom', 'starsector', 'deadair', 'crimson', 'redline', 'lavender', 'delirium'] as const
export type Ad = typeof ADS[number]
const FIRST = [5, 2, 6, 3, 4], WAITING = [1, 7, 0] // what the five boards show at rest, and who is next
const BOARD_ORDER = [3, 0, 1, 4, 2] // snares walk round the city, never the same board twice running

export const PACE = {
  tail: .035,        // seconds a hit takes to reach full light
  kickRest: .3,      // kicks closer together than this shine less, so fast music doesn't strobe
  swapEvery: .42,    // boards change no faster than this
  rollEvery: .24,    // or this, for a snare roll in a build
  snareShare: .5,    // melody notes land in the same band as snares, but softer than this share of them
  hatEvery: .11,     // and hats move the rings and rooms no faster than this
  channelEvery: .3,  // the TV in Dead Air's ad changes channel no faster than this
  wipe: .2,          // one ad slides over the last
  settle: 1.2,       // the city falls back to rest over about this long
}

const clamp = (v: number) => Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0
const smooth = (from: number, to: number, v: number) => { const k = clamp((v - from) / (to - from)); return k * k * (3 - 2 * k) }
const knee = (v: number) => clamp(v) / (clamp(v) + .18)
const ease = (from: number, to: number, dt: number, rise: number, fall = rise) => {
  const next = from + (to - from) * (1 - Math.exp(-dt / (to > from ? rise : fall)))
  return Math.abs(next - to) < 1e-4 ? to : next
}

/** How bright a hit is, `age` seconds after it landed: a quick rise, then a fade. */
export const glowOf = (age: number, fade: number) => {
  if (!(age >= 0) || age > fade * 12) return 0
  const up = clamp((age + .012) / PACE.tail)
  return up * up * (3 - 2 * up) * Math.exp(-Math.max(0, age - PACE.tail) / fade)
}

export function createCityMusic() {
  return {
    session: -1, sequence: 0, song: createStructure(), seenDrops: 0,
    playing: 0,                       // 0 at rest, up to Reactivity while music plays
    kicks: 0, snares: 0, hats: 0,     // running counts
    kick: 0, snare: 0, hat: 0,        // 0–1, for anything that only needs "how lit"
    // The last two kicks, so a new one doesn't cut the old one off half way up a tower.
    kickAges: [Infinity, Infinity], kickPowers: [0, 0],
    snareAge: Infinity, snarePower: 0, snarePeak: 0, hatAge: Infinity, hatPower: 0, ringStep: 0,
    shimmerAge: Infinity, shimmerPower: 0, // light running down the sleeping dragon
    boards: FIRST.map(ad => ({ ad, last: ad, age: Infinity })), waiting: [...WAITING], swaps: 0, sinceSwap: Infinity,
    melody: [0, 0, 0, 0, 0, 0], peaks: [0, 0, 0, 0, 0, 0],
    build: 0, climb: 0, section: 0,
    drops: 0, rollAge: Infinity, rollPower: 0, drop: 0,
    flight: Infinity,                 // seconds since the dragon last left its sign
    comet: 0,                         // extra turns of BIDU's ring
    channel: 2, sinceChannel: Infinity, // Dead Air's ad rests on the colour bars
    road: 0, aurora: 0, stars: 0,     // how much further than usual the music has carried these ads
  }
}
export type CityMusic = ReturnType<typeof createCityMusic>

function changeBoard(m: CityMusic) {
  const board = m.boards[BOARD_ORDER[m.swaps++ % BOARD_ORDER.length]], next = m.waiting.shift()!
  m.waiting.push(board.ad)
  board.last = board.ad; board.ad = next; board.age = 0
  m.sinceSwap = 0
}

// What a drop does inside the ads, `age` seconds after it.
const burst = (age: number) => smooth(0, .12, age) * Math.exp(-Math.max(0, age - .5) / 1.1)
const leap = (age: number) => smooth(0, .12, age) * Math.exp(-(((age - .55) / .55) ** 2))

/** What the billboard ads show at this moment. */
export function adMoment(m: CityMusic, seconds: number): AdMoment {
  const age = Math.min(99, m.rollAge), power = m.rollPower
  return {
    t: seconds, kick: m.kick, snare: m.snare, mel: .6 + ((m.melody[2] + m.melody[3]) / 2 - .6) * m.playing, channel: m.channel,
    hot: power * burst(age), held: power * smooth(.1, .4, age) * (1 - smooth(6, 10, age)), jump: power * leap(age),
    vesper: (age > .55 ? m.drops : m.drops - 1) % 2 === 1, // each drop carries Starsector to the other planet
    road: seconds * 1.6 + m.road, aurora: seconds * 1.1 + m.aurora, stars: seconds * .03 + m.stars,
  }
}

export function updateCityMusic(m: CityMusic, view: MusicFeaturesV1, now: number, delta: number, reactivity: number, reduced: boolean) {
  const dt = Number.isFinite(delta) ? Math.min(.1, Math.max(0, delta)) : 0
  if (!dt) return m
  const gain = clamp(reactivity), live = gain > 0 && musicFeaturesFresh(view, now)
  if (view.session !== m.session || view.sequence < m.sequence) {
    resetStructure(m.song, view.song)
    m.session = view.session; m.sequence = view.sequence; m.seenDrops = 0; m.snarePeak = 0
  }
  m.kickAges[0] += dt; m.kickAges[1] += dt
  m.snareAge += dt; m.hatAge += dt; m.shimmerAge += dt; m.sinceSwap += dt; m.sinceChannel += dt; m.rollAge += dt; m.flight += dt
  for (const board of m.boards) board.age += dt

  m.snarePeak *= Math.exp(-dt / 12)

  // Hits. Old ones are never replayed, and reduced motion takes none.
  if (live && !reduced) for (const hit of view.events) {
    if (hit.session !== view.session || hit.sequence <= m.sequence) continue
    const age = view.updatedAtSeconds - hit.emittedAtSeconds
    if (!(age >= 0 && age <= .25)) continue
    const power = clamp(.4 + 1.5 * clamp(hit.strength)) * gain
    if (hit.band === 'low') {
      const rushed = m.kickAges[0] < PACE.kickRest ? .5 : 1
      m.kickAges[1] = m.kickAges[0]; m.kickPowers[1] = m.kickPowers[0]
      m.kickAges[0] = 0; m.kickPowers[0] = power * rushed
      if (m.kicks++ % 2 === 0 && m.shimmerAge > .9) { m.shimmerAge = 0; m.shimmerPower = power }
    } else if (hit.band === 'mid') {
      const strength = clamp(hit.strength)
      m.snarePeak = Math.max(m.snarePeak, strength, .06)
      if (strength < m.snarePeak * PACE.snareShare) continue
      m.snares++
      m.snareAge = 0; m.snarePower = power
      if (m.sinceChannel >= PACE.channelEvery) { m.channel++; m.sinceChannel = 0 }
      // A soft Reactivity changes fewer boards.
      if (m.sinceSwap >= (m.build > .2 ? PACE.rollEvery : PACE.swapEvery) / Math.max(.25, gain)) changeBoard(m)
    } else if (m.hatAge >= PACE.hatEvery) {
      m.hats++
      m.hatAge = 0; m.hatPower = power
    }
  }
  m.sequence = Math.max(m.sequence, view.sequence)
  m.kick = Math.max(m.kickPowers[0] * glowOf(m.kickAges[0], .16), m.kickPowers[1] * glowOf(m.kickAges[1], .16))
  m.snare = m.snarePower * glowOf(m.snareAge, .16)
  m.hat = m.hatPower * glowOf(m.hatAge, .12)
  m.ringStep = ease(m.ringStep, m.hats, dt, .04)

  // The shape of the song.
  const six = view.energy.six, raw = [six.subBass, six.bass, six.lowMids, six.highMids, six.presence, six.air], song = m.song, built = song.build
  updateStructure(song, knee(Math.max(raw[0], raw[1])), knee((raw[2] + raw[3]) / 2), knee((raw[4] + raw[5]) / 2), live, dt, now)
  const dropped = song.drops !== m.seenDrops
  m.seenDrops = song.drops
  const sounding = live && !song.gap && song.since > 0
  m.playing = ease(m.playing, sounding && !reduced ? gain : 0, dt, .5, PACE.settle)
  m.section = ease(m.section, live ? song.section * gain : 0, dt, reduced ? 4 : 1.2, reduced ? 4 : 1.8)
  if (dropped && !reduced) {
    m.drops++; m.rollAge = 0; m.rollPower = gain
    m.shimmerAge = 0; m.shimmerPower = gain * 1.6
  }
  if (live && !reduced && wakes({ dropped, kicked: m.kickAges[0] === 0, build: built, section: song.section, playedFor: song.since }, m.flight)) m.flight = 0
  m.drop = ease(m.drop, live && !reduced ? song.drop * gain : 0, dt, .25, .5)
  m.build = ease(m.build, live && !reduced && m.rollAge > 5 ? clamp(song.build * 1.25) * gain : 0, dt, .3, m.rollAge < 1 ? .12 : .5)
  m.climb = m.build ** 1.2
  m.comet += dt * (1.6 * m.build + 1.1 * m.drop)
  m.road += dt * 2.2 * m.drop; m.aurora += dt * m.rollPower * burst(m.rollAge); m.stars += dt * 1.5 * m.rollPower * leap(m.rollAge)

  // Each band is judged against its own recent best, so quiet songs move the floors too.
  raw.forEach((v, i) => {
    const level = live && !reduced ? knee(v) : 0
    m.peaks[i] = Math.max(.12, level, m.peaks[i] * Math.exp(-dt / 25))
    m.melody[i] = ease(m.melody[i], clamp((level / m.peaks[i] - .2) / .8) * gain, dt, .07, .3)
  })
  return m
}

/** How far the drop's ring of light has travelled over the city, in metres. */
export const rollRadius = (age: number) => 84 + 125 * age + 90 * age * age
/** The roll is spent once it has passed the last towers. */
export const ROLL_SECONDS = 4

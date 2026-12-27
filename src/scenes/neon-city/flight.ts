// When the dragon flies: now and then, on a drop, it leaves its sign, loops through the city and is back asleep
// about ten seconds later. Pure timing, no three.js; dragonPath.ts holds the route.

/** Seconds from leaving the sign to lying in it again. */
export const FLIGHT_SECONDS = 9.6
/** It sleeps at least this long before another drop can wake it, so it stays a rare sight. */
export const NAP_SECONDS = 60
export const canFly = (sinceTakeOff: number) => sinceTakeOff > FLIGHT_SECONDS + NAP_SECONDS
// A drop this early is usually just the beat coming in, so it only counts after a clear build-up. Many
// songs cut the bass before a drop and show no build-up at all, so later drops never need one.
const OPENING = 20, CLEAR_BUILD = .35
// A song without drops still gets a flight: after this many seconds, on a kick in a loud part.
const PATIENCE = 100
export interface SongMoment { dropped: boolean, kicked: boolean, build: number, section: number, playedFor: number }
export const wakes = (song: SongMoment, sinceTakeOff: number) => canFly(sinceTakeOff) && (song.dropped
  ? song.playedFor > OPENING || song.build > CLEAR_BUILD
  : song.kicked && song.section > .7 && song.playedFor > PATIENCE && sinceTakeOff > PATIENCE)

// Seconds since take-off, and how much of the route is behind it: slow out of the sign, slower past
// the person, slow into the sign.
const PACE = [[0, 0], [.35, .012], [1.2, .11], [2.4, .27], [3.6, .425], [4.6, .55], [5.8, .69], [7.2, .845], [8.4, .955], [FLIGHT_SECONDS, 1]]
const smooth = (from: number, to: number, v: number) => { const k = Math.min(1, Math.max(0, (v - from) / (to - from))); return k * k * (3 - 2 * k) }

export function travelled(age: number) {
  if (!(age > 0)) return 0
  if (age >= FLIGHT_SECONDS) return 1
  const slope = (i: number) => i <= 0 || i >= PACE.length - 1 ? 0 : (PACE[i + 1][1] - PACE[i - 1][1]) / (PACE[i + 1][0] - PACE[i - 1][0])
  const i = PACE.findIndex(([t]) => age < t) - 1, [t0, v0] = PACE[i], [t1, v1] = PACE[i + 1], w = t1 - t0, u = (age - t0) / w
  return v0 * (1 + 2 * u) * (1 - u) ** 2 + v1 * u * u * (3 - 2 * u) + slope(i) * w * u * (1 - u) ** 2 - slope(i + 1) * w * u * u * (1 - u)
}

const SPARKS = 1.6 // seconds they fall
/** Everything about this moment, `age` seconds after take-off (Infinity: asleep) and with the song's `build` from 0 to 1. */
export function flightMoment(age: number, build: number) {
  const flying = age >= 0 && age < FLIGHT_SECONDS, left = FLIGHT_SECONDS - age, landed = smooth(.5, 0, left)
  return {
    flying, travelled: travelled(age),
    grown: flying ? smooth(.3, 2.2, age) * smooth(.4, 2.4, left) : 0,  // larger in the open than in the sign
    sway: flying ? smooth(.8, 2, age) * smooth(.6, 2, left) : 0,
    light: (1.05 + .5 * Math.exp(-Math.max(0, age) / .35)) * (1 - .35 * landed),
    cast: flying ? smooth(0, .5, age) * (1 - landed) : 0,              // light it throws on the city
    sign: flying ? .05 + .95 * landed : 1,                             // the sleeping dragon in the sign
    asleep: flying ? 0 : smooth(1.2, 2.4, -left) * (canFly(age) ? smooth(.4, .2, build) : 1), // its Zs
    alarm: canFly(age) ? smooth(.4, .5, build) : 0,                  // the "!" when a build is about to break
    sparks: age >= 0 && age < SPARKS ? age : left < .15 && left > .15 - SPARKS ? .15 - left : -1, // seconds since they flew, or -1
  }
}

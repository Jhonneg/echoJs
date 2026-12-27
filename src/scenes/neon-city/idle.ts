// The city at rest: how bright each group of lights sits without music, and the few things that
// move on their own (the dragon breathing in its sleep, BIDU's ring, the trains).
const turn = Math.PI * 2

/** Room for light groups in one mesh; the model uses 17 at most. */
export const MAX_GROUPS = 32

/** Resting level of a light group. Names come from the model file. */
export function restLevel(group: string) {
  if (/^LAIN\d$/.test(group)) return .8
  if (group.startsWith('STRIP')) return .55
  if (group.startsWith('HALO')) return .65
  return ({ LAINF: .6, BIDU: .65, RING: 1, TWK: .55, FRAME: .78, DRAGON: .62, ZZZ: 1 } as Record<string, number>)[group] ?? .6
}

/** And while music plays: darker, so each hit has room to shine. */
export function playLevel(group: string) {
  if (/^LAIN\d$/.test(group)) return .13
  if (group.startsWith('STRIP')) return .07
  if (group.startsWith('HALO')) return .16
  return ({ LAINF: .2, BIDU: .62, TWK: .5 } as Record<string, number>)[group] ?? restLevel(group)
}

export const BREATH_SECONDS = 3.2
/** The sleeping dragon's glow, rising and falling around its resting level. */
export const breath = (seconds: number) => 1 + .2 * Math.sin(turn * seconds / BREATH_SECONDS)

// Two railways. `length` is the track's, in metres; a train crosses it, then leaves it empty for a while.
export const TRAINS = [
  { cars: 6, speed: 26, length: 240, gap: 170, start: 90 },
  { cars: 7, speed: -17, length: 310, gap: 120, start: 190 },
] as const

// Aircraft: start x, height, distance (metres), speed (m/s, negative flies left), head start (s).
export const FLIGHTS = [[-70, 58, 150, 26, 0], [80, 66, 230, -30, 3], [-20, 96, 420, 38, 5], [60, 46, 118, -24, 1]] as const

export const CAR_LENGTH = 18
/** Where the rear end of a train is along its track, in metres. */
export function trainAt(line: 0 | 1, seconds: number) {
  const { cars, speed, length, gap, start } = TRAINS[line], train = cars * CAR_LENGTH, loop = length + train + gap
  return ((start + speed * seconds) % loop + loop) % loop - train
}

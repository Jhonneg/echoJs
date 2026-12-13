// Routes start and finish behind the outer towers. Keep a gap between passes.
export const LANES = [
  { y: 151, z: -165, direction: 1, period: 21, offset: 2.8 },
  { y: 130, z: -173, direction: -1, period: 27, offset: 10.5 },
] as const

export function flightX(time: number, lane: (typeof LANES)[number]) {
  const elapsed = (time + lane.offset) % lane.period
  if (elapsed >= 13) return null
  return lane.direction * (elapsed / 13 - 0.5) * 150
}

// Short brownouts at irregular intervals. Never brighten the sign above its normal level.
export function faultAge(time: number, reduced: boolean) {
  if (reduced) return Infinity
  const phase = time % 61
  const age = phase - (phase >= 44 ? 44 : phase >= 23 ? 23 : 9)
  return age >= 0 && age < 0.9 ? age : Infinity
}

export function signPower(age: number) {
  if (age < 0 || age >= 0.9) return 1
  const dip = Math.min(1, age / 0.08) * Math.min(1, (0.9 - age) / 0.55)
  return 1 - dip * 0.68
}

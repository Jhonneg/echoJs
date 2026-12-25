import type { Signal } from './signal.ts'

const follow = (from: number, to: number, dt: number, time: number) =>
  from + (to - from) * -Math.expm1(-dt / time)

export function createRaveMotion() {
  return {
    visit: -1, session: -1, sweep: 0, aim: 0, raise: 0,
    rows: [0, 0, 0], peaks: [0, 0, 0, 0, 0, 0],
    lamps: [0, 0, 0, 0], beat: -1, age: 1, strength: 0,
  }
}

export type RaveMotion = ReturnType<typeof createRaveMotion>

export function moveRave(p: RaveMotion, s: Signal, dt: number) {
  if (p.visit !== s.changes || p.session !== s.session) {
    p.visit = s.changes
    p.session = s.session
    p.beat = s.beats
    p.age = 1
    p.strength = p.aim = p.raise = 0
    p.rows.fill(0)
    p.lamps.fill(0)
    p.peaks.fill(0)
  }
  if (dt <= 0) return

  // A kick starts on stage and reaches the front row 90 ms later.
  if (p.beat !== s.beats) {
    p.beat = s.beats
    p.age = 0
    p.strength = s.kick
  }
  for (let i = 0; i < p.rows.length; i++) {
    const t = Math.max(0, Math.min(1, (p.age - i * .045) / .3))
    const jump = 4 * t * (1 - t) * p.strength
    p.rows[i] = follow(p.rows[i], jump, dt, .025)
  }
  p.age = Math.min(1, p.age + dt)

  // Mid hits steer the fans in opposite directions. A build draws them together.
  p.sweep += dt * (.3 + 1.1 * s.mid + .8 * s.build)
  p.aim = follow(p.aim, (s.claps % 2 ? 1 : -1) * s.snare, dt, .055)
  p.raise = follow(p.raise, Math.max(s.strain, s.drop), dt, .12)
  // Each high hit advances a mirrored pair. Let the last pair fade in place.
  for (let i = 0; i < p.lamps.length; i++) {
    p.lamps[i] = Math.max(p.lamps[i] * Math.exp(-dt / .14), i === s.ticks % 4 ? s.hat : 0)
  }
  for (let i = 0; i < p.peaks.length; i++) {
    p.peaks[i] = Math.max(s.bands[i], p.peaks[i] - dt * .65)
  }
}

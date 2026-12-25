import type { Signal } from './signal.ts'

export function createPerformance() {
  return {
    visit: -1, claps: 0, hop: 0, nod: 0, lean: 0, raise: 0,
    scratch: 0, pull: 0, leftTurn: 0, rightTurn: 0,
  }
}

export type Performance = ReturnType<typeof createPerformance>

const follow = (a: number, target: number, dt: number, tau: number) =>
  a + (target - a) * -Math.expm1(-dt / tau)

export function perform(p: Performance, s: Signal, dt: number) {
  // The show is cached while the other channels play. Don't act out their hits.
  if (p.visit !== s.changes) {
    p.visit = s.changes
    p.claps = s.claps
    p.scratch = p.pull = p.hop = p.nod = p.lean = p.raise = 0
  }
  if (dt <= 0) return

  p.hop = follow(p.hop, s.kick, dt, .04)
  p.nod = follow(p.nod, p.hop, dt, .065)
  const side = s.beats % 2 ? 1 : -1
  p.lean = follow(p.lean, side * (.6 * s.bass + .4 * s.kick), dt, .14)
  const cheer = s.strain > .3 || s.drop > .2 || (s.energy > .6 && s.beats % 16 > 11)
  p.raise = follow(p.raise, cheer ? 1 : 0, dt, cheer ? .14 : .21)

  // Grip the left disc on every fourth mid hit. Both the hand and the
  // record travel through the same angle, then the motor takes over again.
  if (Math.floor(s.claps / 4) > Math.floor(p.claps / 4)) p.scratch = 1
  p.claps = s.claps
  const held = Math.min(dt, .42 * p.scratch)
  p.scratch = Math.max(0, p.scratch - dt / .42)
  const pull = Math.sin(p.scratch * Math.PI * 3) * .58 * Math.min(1, p.scratch * 2)
  p.leftTurn += pull - p.pull + 3.4 * (dt - held)
  p.pull = pull
  p.rightTurn += 3.4 * dt
}

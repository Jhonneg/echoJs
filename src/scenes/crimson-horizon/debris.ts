// How every slab and stone moves. Each one that can be seen has its own spring, so a drop, a second
// drop on the way down and a pause all start from wherever it happens to be. Distances are metres.
import { PERIOD, random, type Cell } from './ground.ts'
import { dip, ease, type Story } from './story.ts'

/** Periods of the valley held at once: the one underfoot and the ones in sight. */
export const COPIES = 3
export const SIGHT = 235
const BEHIND = 14
// A high slab above the flight path must not cross the viewer's height as they arrive. It only sets
// off, up or down, while it is at least this far ahead. Otherwise it waits until they have passed.
const CLEAR = { up: 45, down: 85 }
const clamp = (v: number) => Math.min(1, Math.max(0, v))

/** Up: quick, and a little past its height before it settles. Down: slow, without a bounce. */
export function lift(value: number, speed: number, target: number, dt: number, quick = 1): [number, number] {
  for (let left = Math.min(.1, Math.max(0, dt)); left > 0; left -= 1 / 120) {
    const h = Math.min(left, 1 / 120)
    if (target > 0) speed += (20.5 * quick * quick * (target - value) - 6.2 * quick * speed) * h
    else speed += (-3.2 * value - 3.6 * speed) * h
    value += speed * h
  }
  return target > 0 || value > .003 ? [value, speed] : [0, 0]
}

export interface Slab {
  cell: Cell, geometry: number, copy: number, z: number, top: number, turn: [number, number, number], pick: number[], group: number, above: boolean
  grown: number, speed: number, wait: number, risen: boolean, trace: number, visible: boolean
}
/** `cells` are the ones that can rise, in the order of their shapes. */
export function createSlabs(cells: Cell[]): Slab[] {
  return Array.from({ length: COPIES }, () => cells.map((cell, geometry): Slab => ({ cell, geometry, copy: -1, z: -1e6, top: 0, turn: [0, 0, 0], pick: [], group: 0, above: false, grown: 0, speed: 0, wait: 0, risen: false, trace: 1, visible: false }))).flat()
}
/** A slab's place in one period: how high it goes and which way it leans there. */
export function placeSlab(s: Slab, copy: number) {
  const r = random(s.geometry * 977 + copy * 7919 + 5)
  for (let i = 0; i < 6; i++) r()
  const pick = s.pick = [r(), r(), r(), r(), r(), r()], { cell } = s, d = Math.abs(cell.x)
  const over = pick[2] > .86, stays = !over && pick[3] < .22, side = ease(cell.radius + 2.6, cell.radius + 7.6, d)
  s.copy = copy; s.z = cell.z + copy * PERIOD; s.above = over && d < cell.radius * 1.2 + 4
  // Slabs on the flight path stay low or pass well overhead, whichever way the mouse leans the view.
  s.top = stays ? 0 : over ? 16 + 9 * pick[0] : (1 - side) * (.25 + .8 * pick[1]) + side * (1 + 17 * pick[0] ** 1.6)
  s.turn = [(pick[4] - .38) * .8, (pick[0] - .5) * .5, Math.sign(cell.x) * .12 + (pick[5] - .5) * .75]
  s.group = Math.min(2, Math.floor(pick[1] * 3))
}
const released = (s: Story, z: number) => s.up && z >= s.front

/** Moves every slab on by one frame. Slabs first seen in the distance start where they belong. */
export function moveSlabs(slabs: Slab[], story: Story, distance: number, dt: number) {
  const first = Math.floor((distance - BEHIND) / PERIOD), target = story.presence
  for (let i = 0; i < slabs.length; i++) {
    const s = slabs[i], slot = Math.floor(i / (slabs.length / COPIES)), copy = first + ((slot - first) % COPIES + COPIES) % COPIES
    if (s.copy !== copy) { placeSlab(s, copy); s.visible = false }
    const near = s.z - distance, seen = near > -BEHIND && near < SIGHT, loose = released(story, s.z) && (!s.above || target > .5), full = s.above ? 1 : target
    if (seen && !s.visible) { s.risen = loose; s.grown = loose ? full : 0; s.speed = 0; s.wait = 0; s.trace = 1 }
    s.visible = seen
    if (!seen) continue
    // They don't all start at once, and they come down over about a second more.
    if (loose !== s.risen && !(s.above && near < (loose ? CLEAR.up : CLEAR.down))) { s.wait += dt; if (s.wait > (loose ? .12 * s.pick[2] : .2 + 1.1 * s.pick[4])) { s.risen = loose; s.wait = 0 } } else s.wait = 0
    ;[s.grown, s.speed] = lift(s.grown, s.speed, s.risen ? full : 0, dt)
    // The line around a slab goes out on the way down and returns when it has closed.
    s.trace = clamp(s.trace + dt / 1.4 * (s.risen || !s.grown ? 1 : -1))
  }
}
/** Where a slab is, written into `out`: x, y, z (along the valley), three turns and a scale. */
export function poseSlab(s: Slab, story: Story, distance: number, out: number[]) {
  const { cell, pick, turn } = s, up = Math.sign(cell.x), t = story.time, height = s.top * s.grown, tip = Math.min(1, s.top / 4) * s.grown
  const shiver = story.charge ** 2 * (.05 + .16 * pick[0]) * (.6 + .4 * Math.sin(t * (9 + 8 * pick[1]) + pick[2] * 9)), drift = Math.sin(t * .6 + pick[3] * 6.3)
  out[0] = cell.x + up * height * .12
  out[1] = cell.y + height + shiver + Math.min(1, height / 3) * (.16 * drift - .55 * dip(story, s.z, distance))
  out[2] = s.z + height * .25
  out[3] = turn[0] * tip + .03 * drift * tip + shiver * .08
  out[4] = turn[1] * tip
  out[5] = turn[2] * tip + shiver * .05 * up
  out[6] = 1 - .032 * clamp(s.grown) - .012 * story.charge
}

export interface Stone { x: number, z: number, size: number, flat: number, hover: number, top: number, when: number, spin: [number, number, number], r: number, big: boolean, copy: number, held: number, out: number, speed: number, seen: boolean }
export function createStones(share: number): Stone[] {
  const stones: Stone[] = []
  for (let copy = 0; copy < COPIES; copy++) {
    const r = random(99)
    for (let i = 0; i < PERIOD / 3 * 13 * share; i++) {
      const big = r() < .13, size = big ? .28 + .75 * r() ** 2.5 : .05 + .2 * r() ** 2, z = r() * PERIOD, x = (r() - .5) * 42
      let top = -1 + 17 * r() ** 1.5
      // Nothing hangs where the viewer flies.
      if (Math.abs(x) < 5 + size && top > 1) top = Math.abs(x) < 2.8 ? 1.6 : top > 2.6 && top < 11 ? (r() < .5 ? 1.6 : 13) : top
      stones.push({ x, z, size, flat: .6 + .4 * r(), hover: big ? .35 + 1.3 * r() : .3 + 3.2 * r() ** 1.6, top: big ? top : top * 1.15, when: big ? .5 + .4 * r() : .06 + .55 * r(), spin: [r() * 6.28, r() * 6.28, r() * 6.28], r: r(), big, copy, held: 0, out: 0, speed: 0, seen: false })
    }
  }
  return stones
}
/** Moves a stone on and writes its pose like poseSlab's. Returns false when it is out of sight. */
export function moveStone(s: Stone, story: Story, distance: number, dt: number, out: number[]) {
  const first = Math.floor((distance - 4) / PERIOD), z = s.z + (first + ((s.copy - first) % COPIES + COPIES) % COPIES) * PERIOD, near = z - distance
  if (near < -4 || near > (s.big ? 170 : 75)) return s.seen = false
  const loose = released(story, z), build = ease(s.when, s.when + .35, story.charge)
  if (!s.seen) { s.out = loose ? story.presence : 0; s.speed = 0; s.held = build; s.seen = true }
  // Pebbles leave the ground during a build and hang there until the drop takes them.
  s.held = Math.max(build, s.held - dt / 1.5)
  ;[s.out, s.speed] = lift(s.out, s.speed, loose ? story.presence : 0, dt, 1.2)
  const float = Math.max(s.held, s.out), rest = s.size * .12, turn = story.clock * (s.r - .5) * 1.1
  out[0] = s.x
  out[1] = rest + s.hover * ease(0, 1, s.held) * (1 - clamp(s.out)) + Math.max(0, s.top) * s.out + float * (.12 * Math.sin(story.time * 1.4 + s.r * 9) - .25 * dip(story, z, distance))
  out[2] = z
  out[3] = s.spin[0] + turn * float; out[4] = s.spin[1] + turn * .7 * float; out[5] = s.spin[2]
  out[6] = s.size
  return true
}

import assert from 'node:assert/strict'
import test from 'node:test'
import { COURSE, courseTable, createPetals, drift, FEW, fieldEdge, front, hovering, LAST, SAMPLES, STRIDE, travel } from '../src/scenes/lavender-day/petalsPath.ts'

const COUNT = 2500, data = createPetals(COUNT), ASPECT = 16 / 9, FRAME = 1 / 60
const flying = Array.from({ length: COUNT - FEW }, (_, i) => i + FEW)
/** Everything a flight shows between two moments: the longest step, the sharpest change of step, and whether all of it is a number. */
function fly(petals: number[], fallsAt: number, until: number) {
  let step = 0, jolt = 0, finite = true
  for (const i of petals) {
    let a: number[] | undefined, b: number[] | undefined
    for (let t = 0; t < until; t += FRAME) {
      // The scene's own order: petals hover during the build, and the hovering ends within about a second of the drop.
      const c = travel(data, i, t, t >= fallsAt ? t - fallsAt : -1, Math.exp(-t / .35), 4 + t)
      finite &&= c.every(Number.isFinite)
      if (b && b[3] > .03 && c[3] > .03) {
        step = Math.max(step, Math.hypot((c[0] - b[0]) * ASPECT, c[1] - b[1]))
        if (a && a[3] > .03) jolt = Math.max(jolt, Math.hypot((c[0] - 2 * b[0] + a[0]) * ASPECT, c[1] - 2 * b[1] + a[1]))
      }
      a = b; b = c
    }
  }
  return { step, jolt, finite }
}

test('the table and the petals hold only usable numbers', () => {
  assert.ok(courseTable().every(Number.isFinite)); assert.equal(courseTable().length, SAMPLES * 12)
  assert.ok(data.every(Number.isFinite)); assert.equal(data.length, COUNT * STRIDE)
  for (const row of [COURSE.gust, COURSE.steady]) for (let i = 1; i < SAMPLES; i++) assert.ok(row[i] >= row[i - 1], 'petals never go back')
  for (let i = 0; i < COUNT; i++) assert.ok(data[i * STRIDE + 4] <= LAST + 1e-3 && data[i * STRIDE + 2] > 1)
  assert.deepEqual(createPetals(300), createPetals(300))
})

test('petals cross the clouds, reach the summit and open the curtain in time', () => {
  const at = (t: number) => flying.map(i => travel(data, i, t, -1, 0, t)).filter(p => p[3] > .1)
  assert.ok(at(.1).length < COUNT * .1)
  const clouds = at(1.2).filter(([u, v]) => u < .5 && v > fieldEdge(u) + .03).length
  assert.ok(clouds > 100, `${clouds} over the clouds at 1.2 s`)
  assert.ok(at(1.2).every(p => p[2] < 90), 'none near the summit yet')
  const summit = at(3.3).filter(([u, v]) => u > .68 && v > .82).length
  assert.ok(summit > 100, `${summit} at the summit at 3.3 s`)
  assert.ok(at(6).some(p => p[0] < .1 && p[2] > 200), 'petals at the far end of the curtain')
  assert.ok(front(5.75) > 1.1 && front(2.75) === .5 && front(0) === 0)
  // The river has run dry. All are in the curtain, and the few that don't show are starting over at its hem.
  assert.ok(at(16).length >= flying.length * .75 && at(16).every(p => p[2] > 90), `${at(16).length} of ${flying.length}`)
  const later = flying.map(i => [travel(data, i, 16, -1, 0, 16), travel(data, i, 18, -1, 0, 18)]).filter(([a, b]) => a[3] > .5 && b[3] > .5)
  assert.ok(later.filter(([a, b]) => b[1] > a[1]).length > later.length * .7, 'they rise through the silk')
})

test('nothing jumps between two frames, whenever the curtain comes down', () => {
  const some = flying.filter(i => i % 9 === 0)
  for (const falls of [.4, 1.3, 2.6, 4.2, 7, 12, 26]) {
    const { step, jolt, finite } = fly(some, falls, falls + 5.5)
    assert.ok(finite, `falls at ${falls}`)
    assert.ok(step < .06, `step ${step.toFixed(3)} when it falls at ${falls}`)
    // The river's tight turns, taken at speed, come to .022.
    assert.ok(jolt < .028, `jolt ${jolt.toFixed(4)} when it falls at ${falls}`)
  }
})

test('the petals are down and gone before the fall ends', () => {
  for (const falls of [.5, 2, 5, 20]) {
    for (const i of flying) assert.equal(travel(data, i, falls + 5.8, 5.8, 0, 3)[3], 0)
    const late = flying.map(i => travel(data, i, falls + 4.6, 4.6, 0, 3)).filter(p => p[3] > .1)
    if (falls >= 5) assert.ok(late.length > 50 && late.filter(p => p[1] < .55).length > late.length * .6, 'some have come far down')
  }
})

test('hovering petals stay near the flowers and a smaller drop lands', () => {
  for (let i = FEW; i < hovering(COUNT); i++) {
    const rest = data.slice(i * STRIDE, i * STRIDE + 2), [u, v, , shown] = travel(data, i, -1, -1, 1, 5)
    assert.ok(shown > .5 && Math.abs(u - rest[0]) < .08 && v > rest[1] - .05 && v < rest[1] + .35)
  }
  assert.ok(flying.filter(i => i >= hovering(COUNT)).every(i => travel(data, i, -1, -1, 1, 5)[3] === 0))
  let step = 0
  for (let i = 0; i < FEW; i++) {
    let before: number[] | undefined
    for (let t = 0; t < 6; t += FRAME) {
      const p = drift(data, i, t); assert.ok(p.every(Number.isFinite))
      if (before) step = Math.max(step, Math.hypot((p[0] - before[0]) * ASPECT, p[1] - before[1]))
      before = p
    }
    assert.equal(before![3], 0)
  }
  assert.ok(step < .03, `step ${step.toFixed(3)}`)
})

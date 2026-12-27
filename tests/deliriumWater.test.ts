import assert from 'node:assert/strict'
import test from 'node:test'
import { beachSlope, cloudNoise, eyeHeight, framing, horizon, seaBed, waterline } from '../src/scenes/delirium/environment.ts'
import { STORY } from '../src/scenes/delirium/planet.ts'
import { createDroplets, seaShape, seaSurface } from '../src/scenes/delirium/tide.ts'

// The sea's own GLSL, run as JavaScript. It uses only scalars, one vec2 argument and a few built-ins.
type Point = { x: number, y: number }
type Sea = Record<'surface' | 'seaBank', (p: Point) => number> & Record<'crestHeight' | 'surge', (x: number) => number>
const script = (seaShape + seaSurface)
  .replace(/^float (\w+)\((.*?)\) \{/gm, (_, name: string, args: string) => `function ${name}(${args.replace(/\b(?:float|vec2) /g, '')}) {`)
  .replace(/\b(?:const )?float (?=\w+ =)/g, 'let ')
const build = new Function('time', 'bay', 'wave', `const { sin, cos, exp, sqrt, min, max } = Math
  const smoothstep = (a, b, v) => { const k = min(1, max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k) }
  const mix = (a, b, k) => a + (b - a) * k
  ${script}
  return { surface, seaBank, crestHeight, surge }`) as (time: number, bay: { z: number }, wave: Point) => Sea
const sea = (time: number, tide = 0, place: number = STORY.waveFrom, height = 0) => build(time, { z: tide }, { x: place, y: height })
const line = (x: number) => waterline + 1.05 * x // roughly how far out the calm water starts
// Where the water meets the sand along one line of sight, as a distance from the eye.
function edge(s: Sea, x: number) {
  for (let d = .5; d < 60; d += .05) if (s.surface({ x, y: -d }) > s.seaBank({ x, y: -d })) return d
  return NaN
}

test('both tide meshes face up and cover the near beach through the harbour', () => {
  const counts = [false, true].map(low => {
    const mesh = seaBed(low)
    const positions = mesh.getAttribute('position')
    const index = mesh.getIndex()!
    assert.ok(positions.count < 65536)
    assert.ok(-positions.getZ(0) < eyeHeight / (1 - horizon))
    assert.ok(-positions.getZ(positions.count - 1) > 300)
    for (let i = 0; i < index.count; i += 3) {
      const a = index.getX(i), b = index.getX(i+1), c = index.getX(i+2)
      const x = positions.getX(a), z = positions.getZ(a)
      assert.ok((positions.getZ(b)-z)*(positions.getX(c)-x) > (positions.getX(b)-x)*(positions.getZ(c)-z))
    }
    return positions.count
  })
  assert.ok(counts[1] < counts[0] / 2)
  assert.ok(eyeHeight > beachSlope * waterline)
})

test('the grid resolves the central waterline and covers the wide view at both quality levels', () => {
  const aspect = 21 / 9
  const halfWidth = Math.tan(framing(aspect).fov * Math.PI / 360) * aspect
  for (const low of [false, true]) {
    const positions = seaBed(low).getAttribute('position')
    // At x = 0 the undisturbed beach meets the water at the waterline.
    const spacing = low ? .5 : .3
    let previous = 0, found = false
    for (let i = 0; i < positions.count; i++) {
      const d = -positions.getZ(i)
      if (i === 0 || positions.getZ(i-1) !== -d) {
        assert.ok(positions.getX(i) <= -halfWidth*d - 1.55)
      }
      if (i === positions.count-1 || positions.getZ(i+1) !== -d) {
        assert.ok(positions.getX(i) >= halfWidth*d + 1.55)
      }
      if (positions.getX(i) !== 0) continue
      if (previous < waterline && d >= waterline) {
        assert.ok(d-previous < spacing)
        assert.ok(positions.getX(i+1) < spacing)
        found = true
      }
      previous = d
    }
    assert.ok(found)
  }
})

test('the skyline and palm crown keep their place in the perspective frame', () => {
  for (const aspect of [390/844, 1, 16/9, 21/9]) {
    const { fov, coastScale, cityScale, cityX, coastX } = framing(aspect)
    const span = 2 * Math.tan(fov * Math.PI / 360) * aspect
    const city = .5 + (cityX + cityScale * 319) / (265 * span)
    const palm = .5 + (coastX + coastScale * 21.7) / (40 * span)
    assert.ok(Math.abs(city - .2) < .001)
    assert.ok(Math.abs(palm - .84) < .001)
  }
})

test('the same density field is available after leaving and re-entering Delirium', () => {
  const a = cloudNoise(), b = cloudNoise()
  assert.deepEqual(a.image.data, b.image.data)
  assert.equal(a.image.data?.length, 64 ** 3)
})

test('the drop\'s wave joins and leaves the sea without a step', () => {
  for (const [place, tide] of [[STORY.waveFrom, 1], [STORY.waveTo, STORY.ebb], [-8, .4]]) {
    const calm = sea(7, tide), first = sea(7, tide, place, 1e-6)
    for (let x = -20; x <= 20; x += 2.5) for (let d = 1; d < 90; d += 1.5) {
      assert.ok(Math.abs(first.surface({ x, y: -d }) - calm.surface({ x, y: -d })) < .003)
    }
  }
})

test('the wave grows on its way in, falls into a sheet up the sand and dies at the headland', () => {
  const heights = [-26, -16, -7].map(place => sea(3, 0, place, 1).crestHeight(0))
  assert.ok(heights[0] > .1 && heights[1] > heights[0] && heights[2] > heights[1])
  assert.ok(sea(3, 0, 1.9, 1).crestHeight(0) < .05)
  assert.equal(sea(3, 0, -7, 1).crestHeight(19), 0)
  assert.equal(sea(3, 0, -7, 1).surge(0), 0)
  assert.ok(edge(sea(3, 0, 1, 1), 0) < edge(sea(3), 0) - 2.5)
  // It drains with the wave.
  assert.ok(edge(sea(3, 0, 1, .2), 0) > edge(sea(3, 0, 1, 1), 0) + 1)
})

test('the crest stands clear of the sea around it at the place the story gives', () => {
  for (const place of [-20, -12, -7]) {
    const s = sea(5, 0, place, 1), calm = sea(5)
    let best = 0, at = 0
    for (let d = 5; d < 45; d += .1) {
      const lift = s.surface({ x: 0, y: -d }) - calm.surface({ x: 0, y: -d })
      if (lift > best) { best = lift; at = d }
    }
    assert.ok(best > .5)
    assert.ok(Math.abs(at - (line(0) - place)) < 1)
  }
})

test('the tide uncovers sand steadily, once, and leaves the headland in the water', () => {
  for (const time of [0, 9.3, 41]) for (const x of [-6, 0, 5]) {
    let previous = edge(sea(time), x)
    assert.ok(Math.abs(previous - line(x)) < 3)
    for (let tide = .1; tide <= 1.001; tide += .1) {
      const s = sea(time, tide), next = edge(s, x)
      assert.ok(next > previous && next < previous + 3)
      previous = next
      // No pools: from the water's edge outwards the sand stays covered.
      for (let d = next + .1; d < next + 12; d += .1) assert.ok(s.surface({ x, y: -d }) > s.seaBank({ x, y: -d }) - .02)
    }
    assert.ok(previous > line(x) + 7)
  }
  assert.ok(Math.abs(sea(0, 1).surface({ x: 12, y: -40 }) - sea(0).surface({ x: 12, y: -40 })) < 1e-9)
})

test('an arriving wave brings the sea back behind it', () => {
  const s = sea(2, 1, -6, 1), empty = sea(2, 1)
  assert.ok(s.surface({ x: 0, y: -(waterline + 11) }) > empty.surface({ x: 0, y: -(waterline + 11) }) + .4)
  assert.ok(Math.abs(s.surface({ x: 0, y: -(waterline + 1) }) - empty.surface({ x: 0, y: -(waterline + 1) })) < .02)
})

test('spray is repeatable, spread along the whole crest and mostly fine drops', () => {
  const drops = createDroplets(3000)
  assert.deepEqual(drops, createDroplets(3000))
  let puffs = 0
  for (let i = 0; i < drops.length; i += 4) {
    assert.ok(drops[i] >= -24 && drops[i] <= 19)
    assert.ok(drops[i + 1] >= 0 && drops[i + 1] < 1 && drops[i + 3] > 0 && drops[i + 3] < 1)
    if (drops[i + 3] > .1) puffs++
  }
  assert.ok(puffs > 150 && puffs < 450)
})

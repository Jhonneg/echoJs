import test from 'node:test'
import assert from 'node:assert/strict'
import { createMusicFeatureStore, type MusicFeaturesV1 } from '../src/audio/musicFeatures.ts'
import { routeLayout } from '../src/scenes/starsector/cockpit.ts'
import { createFlight, FLIGHT, ROUTE, updateFlight } from '../src/scenes/starsector/flight.ts'
import { createRouteMap, updateRouteMap } from '../src/scenes/starsector/routeMap.ts'

const base = createMusicFeatureStore().reader.read()
const apart = (a: number, b: number) => Math.abs(((a - b + 6) % 4) - 2)

function fly(region: number, hz = 60) {
  const s = createFlight(), map = createRouteMap()
  let frame = 0
  function step(gain = 1, reduced = false) {
    const now = ++frame / hz
    const v: MusicFeaturesV1 = { ...base, status: 'active', updatedAtSeconds: now, frame, session: 1, energy: { ...base.energy, overall: 0.05 } }
    updateFlight(s, v, now, 1 / hz, gain, reduced, { x: 0, y: 0 })
    updateRouteMap(map, s, 1 / hz, reduced)
    return { ...map, phase: s.phase, target: s.region }
  }
  s.region = s.visibleRegion = region
  const run = (seconds: number, gain?: number, reduced?: boolean) => Array.from({ length: Math.round(seconds * hz) }, () => step(gain, reduced))
  run(3)
  return { s, map, step, run }
}
function launch(region: number, hz?: number) {
  const flight = fly(region, hz)
  flight.s.phase = 'ignition'
  flight.s.elapsed = 0
  return flight
}

test('a jump swings the destination to the front as the tunnel opens, from every place and at every frame rate', () => {
  for (const hz of [30, 60, 120])
    for (let region = 0; region < ROUTE.length; region++) {
      const rows = launch(region, hz).run(8)
      const next = (region + 1) % ROUTE.length, name = `${ROUTE[region]} at ${hz} Hz`
      assert.ok(rows.filter(r => r.phase === 'ignition').every(r => apart(r.ring, region) < 0.01), `${name}: still until the tunnel`)
      const exit = rows.find(r => r.phase === 'exit')!
      assert.ok(apart(exit.ring, next) < 0.03, name)
      assert.ok(rows.every((r, i) => !i || apart(r.ring, rows[i - 1].ring) * hz < 1.3), `${name}: no snap`)
      assert.ok(rows.every((r, i) => !i || apart(r.ship, rows[i - 1].ship) * hz < 2.6), `${name}: the ship glides on`)
      // The name of the place left behind has gone before the new one takes over.
      assert.ok(rows[rows.indexOf(exit) - 1].leaving > 0.95 && exit.ahead < 0.1, name)
      const end = rows.at(-1)!
      assert.ok(end.region === next && end.ahead > 0.99 && end.leaving < 0.01 && apart(end.ship, next + 0.2) < 0.05, name)
    }
})

test('pausing in the tunnel swings the ring back without a snap', () => {
  const { s, step, run } = launch(1)
  while (s.phase !== 'tunnel' || s.elapsed < 1.1) step()
  const before = step()
  assert.ok(before.ring > 1.3)
  const rows = [before, ...run(2, 0)]
  assert.ok(rows.every((r, i) => !i || (r.ring <= rows[i - 1].ring + 1e-9 && rows[i - 1].ring - r.ring < 0.15)))
  assert.ok(apart(rows.at(-1)!.ring, 1) < 0.01 && rows.at(-1)!.leaving < 0.01 && rows.at(-1)!.since > 2)
})

test('a passage without a jump swings slowly, and reduced motion changes place without a swing', () => {
  const { s, run } = fly(3)
  s.routeTime = FLIGHT.passage - FLIGHT.dissolve - 0.5
  const rows = run(10)
  assert.ok(rows.every((r, i) => !i || apart(r.ring, rows[i - 1].ring) * 60 < 0.35))
  assert.equal(rows.at(-1)!.region, 0)
  assert.ok(apart(rows.at(-1)!.ring, 0) < 0.01)

  const still = fly(0)
  still.s.routeTime = FLIGHT.passage - FLIGHT.dissolve - 0.5
  const steps = still.run(10, 1, true)
  assert.deepEqual([...new Set(steps.map(r => r.ring))], [0, 1])
  assert.ok(steps.every(r => r.leaving === 0 && r.ahead === 1 && Math.abs(r.ship - r.ring - 0.48) < 0.29))
})

test('the route map fits the console screen on every screen shape', () => {
  for (const [width, height] of [[320, 568], [360, 640], [375, 667], [390, 844], [430, 932], [568, 320], [600, 960], [620, 900], [667, 375], [768, 1024], [844, 390], [1280, 720], [1600, 900], [2560, 1080]]) {
    const { stacked, y, rx, ry, place, label, small, names } = routeLayout(width, height)
    const name = `${width}x${height}`
    // Half the console screen's height, and half its width, which grows toward the bottom.
    const half = 0.1325 * height / 2
    const side = (at: number) => (0.157 + 0.031 * (at + half) / (2 * half)) * width / 2
    // Every point the four places pass through, with the widest and tallest of the miniatures.
    for (let leg = 0; leg < 4; leg += 0.05) {
      const a = Math.PI * 2 * 0.325 - leg * Math.PI / 2, depth = (Math.sin(a) + 1) / 2
      if (stacked && leg > 1.05 && leg < 3) continue
      const r = place * (0.36 + 0.24 * depth + 0.4 * (1 - Math.min(1, leg, 4 - leg)))
      const x = Math.cos(a) * rx, centre = y + Math.sin(a) * ry - r * 0.55
      assert.ok(Math.abs(x) + r * 1.9 <= side(centre), `${name}: leg ${leg.toFixed(2)} fits across`)
      assert.ok(centre - r * 1.15 >= -half && centre + r <= names - label * 0.5, `${name}: leg ${leg.toFixed(2)} fits between the top and the names`)
    }
    assert.ok(label >= 8 && names + label * 0.5 <= half, name)
    if (stacked) {
      const second = names + label * 0.62 + small * 0.6
      assert.ok(9 * 0.61 * label <= 2 * side(names) && 11 * 0.61 * small <= 2 * side(second), `${name}: names fit across`)
      assert.ok(small > 7 && second + small * 0.5 <= half, name)
    } else assert.ok(21 * 0.61 * label <= 2 * side(names), `${name}: names fit across`)
  }
})

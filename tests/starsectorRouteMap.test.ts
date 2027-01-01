import test from 'node:test'
import assert from 'node:assert/strict'
import { createMusicFeatureStore, type MusicFeaturesV1 } from '../src/audio/musicFeatures.ts'
import { routeLayout } from '../src/scenes/starsector/cockpit.ts'
import { createFlight, FLIGHT, ROUTE, updateFlight } from '../src/scenes/starsector/flight.ts'
import { createRouteMap, drawRouteMap, updateRouteMap } from '../src/scenes/starsector/routeMap.ts'

const base = createMusicFeatureStore().reader.read()
const count = ROUTE.length
// Legs between two points, the short way round the ring.
const apart = (a: number, b: number) => Math.abs(((a - b + count * 1.5) % count) - count / 2)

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
    for (let region = 0; region < count; region++) {
      const rows = launch(region, hz).run(8)
      const next = (region + 1) % count, name = `${ROUTE[region]} at ${hz} Hz`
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
  const { s, run } = fly(count - 1)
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
  const longest = Math.max(...ROUTE.map(name => name.length))
  const pair = Math.max(...ROUTE.map((name, i) => name.length + 3 + ROUTE[(i + 1) % count].length))
  for (const [width, height] of [[320, 568], [360, 640], [375, 667], [390, 844], [430, 932], [568, 320], [600, 960], [620, 900], [667, 375], [768, 1024], [844, 390], [1280, 720], [1600, 900], [2560, 1080]]) {
    const { stacked, y, rx, ry, place, label, small, names } = routeLayout(width, height)
    const name = `${width}x${height}`
    // Half the console screen's height, and half its width, which grows toward the bottom.
    const half = 0.1325 * height / 2
    const side = (at: number) => (0.157 + 0.031 * (at + half) / (2 * half)) * width / 2
    // Every point the five places pass through, with the widest and tallest of the miniatures.
    for (let leg = 0; leg < count; leg += 0.05) {
      const a = Math.PI * 2 * 0.325 - leg * Math.PI * 2 / count, depth = (Math.sin(a) + 1) / 2
      // Phones show only the lane's two ends, and the next one fading in on a swing.
      if (stacked && leg >= 2 && leg <= count - 1) continue
      const r = place * (0.36 + 0.24 * depth + 0.4 * (1 - Math.min(1, leg, count - leg)))
      const x = Math.cos(a) * rx, centre = y + Math.sin(a) * ry - r * 0.55
      assert.ok(Math.abs(x) + r * 1.9 <= side(centre), `${name}: leg ${leg.toFixed(2)} fits across`)
      assert.ok(centre - r * 1.15 >= -half && centre + r <= names - label * 0.5, `${name}: leg ${leg.toFixed(2)} fits between the top and the names`)
    }
    assert.ok(label >= 8 && names + label * 0.5 <= half, name)
    if (stacked) {
      const second = names + label * 0.62 + small * 0.6
      assert.ok(longest * 0.61 * label <= 2 * side(names) && (longest + 2) * 0.61 * small <= 2 * side(second), `${name}: names fit across`)
      assert.ok(small > 7 && second + small * 0.5 <= half, name)
    } else assert.ok(pair * 0.61 * label <= 2 * side(names), `${name}: names fit across`)
  }
})

test('every place has its own drawing and its name on the map', () => {
  const drawings = new Set<string>()
  for (let region = 0; region < count; region++) {
    const { s, map } = fly(region)
    const colours: string[] = [], names: string[] = []
    const gradient = { addColorStop: (_: number, colour: string) => colours.push(colour) }
    const c = new Proxy({} as Record<string, unknown>, {
      get: (kept, key: string) => kept[key] ?? ((...args: unknown[]) => {
        if (key === 'fillText') names.push(String(args[0]))
        return key === 'measureText' ? { width: 8 } : gradient
      }),
    })
    drawRouteMap(c as unknown as CanvasRenderingContext2D, routeLayout(390, 844), map, s)
    assert.ok(colours.every(colour => /^#([0-9a-f]{6}|[0-9a-f]{8})$/.test(colour)), ROUTE[region])
    assert.deepEqual(names, [ROUTE[region].toUpperCase(), '→ ' + ROUTE[(region + 1) % count].toUpperCase()])
    drawings.add(colours.join())
  }
  assert.equal(drawings.size, count)
})

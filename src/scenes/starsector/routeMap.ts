import { FLIGHT, ROUTE, routeProgress, type Flight } from './flight.ts'
import type { RouteLayout } from './cockpit.ts'

// The console's route map: a tilted ring of the five places. The current one sits at the front
// left and the next at the right, so the lane between them crosses the front.
const tau = Math.PI * 2
const LEG = tau / ROUTE.length
const HERE = tau * 0.325
const cyan = '#7cfcff', gold = '#ffbd66', steel = '#98bed3'
const placeColours = ['#ffca65', '#ce94ff', '#86eaff', '#ff7845', '#d6e2ff']
const clamp = (x: number) => Math.max(0, Math.min(1, x))
const ease = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x))
const approach = (x: number, target: number, dt: number, time: number) => x + (target - x) * -Math.expm1(-dt / time)
// The short way round the ring, in legs.
const turnTo = (from: number, to: number) => {
  const n = ROUTE.length
  return ((((to - from + n / 2) % n) + n) % n) - n / 2
}

export function createRouteMap() {
  return {
    region: 0,
    ring: 0, // the leg at the front, between places while the ring swings
    ship: 0.2, // legs from Aurelia
    leaving: 0, // 1 once the name of the place left behind has gone
    since: 10, // seconds since the last arrival
    ahead: 1, // how far the next name has come in after an arrival
  }
}
export type RouteMap = ReturnType<typeof createRouteMap>

// Everything glides toward where the flight says it should be, so a jump cut short by a pause
// swings back instead of snapping.
export function updateRouteMap(map: RouteMap, s: Flight, seconds: number, reduced: boolean) {
  const dt = Math.max(0, Math.min(0.1, seconds))
  // In the last seconds of a passage the next place is already outside.
  const passing = ease((s.routeTime - FLIGHT.passage + FLIGHT.dissolve) / FLIGHT.dissolve)
  if (reduced) {
    // Places change without any swing.
    map.region = s.visibleRegion
    map.ring = s.visibleRegion
    map.ship = s.visibleRegion + 0.2 + (s.visibleRegion === s.region ? 0.56 * routeProgress(s) : 0)
    map.leaving = 0
    map.since = 10
    map.ahead = 1
    return
  }
  map.since += dt
  if (map.region !== s.region) {
    map.region = s.region
    map.since = map.leaving = map.ahead = 0
  }
  const { phase, elapsed } = s
  // Done by the earliest exit, so the destination reaches the front as the tunnel opens.
  const swing = phase === 'tunnel' ? ease((elapsed - 0.1) / (FLIGHT.minimumTunnel - 0.4)) : passing
  const leaving = phase === 'ignition' ? 0.4 * ease(elapsed / FLIGHT.ignition) : phase === 'tunnel' ? 0.4 + 0.6 * ease(elapsed / 1.5) : passing
  map.ring = (map.ring + turnTo(map.ring, s.region + swing) * -Math.expm1(-dt / 0.12) + ROUTE.length) % ROUTE.length
  map.ship = (map.ship + turnTo(map.ship, s.region + 0.2 + 0.56 * routeProgress(s)) * -Math.expm1(-dt / 0.2) + ROUTE.length) % ROUTE.length
  map.leaving = approach(map.leaving, leaving, dt, 0.12)
  map.ahead = approach(map.ahead, map.since > 1.6 ? 1 : 0, dt, 0.25)
}

type C = CanvasRenderingContext2D
function ball(c: C, r: number, stops: [number, string][], lx = -0.35, ly = -0.4) {
  const g = c.createRadialGradient(lx * r, ly * r, r * 0.05, lx * r * 0.4, ly * r * 0.4, r * 1.15)
  for (const [at, colour] of stops) g.addColorStop(at, colour)
  c.fillStyle = g
  c.beginPath()
  c.arc(0, 0, r, 0, tau)
  c.fill()
}
function glow(c: C, x: number, y: number, r: number, colour: string, alpha = 1) {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, colour)
  g.addColorStop(1, colour.slice(0, 7) + '00')
  const before = c.globalAlpha
  c.globalAlpha = before * alpha
  c.fillStyle = g
  c.beginPath()
  c.arc(x, y, r, 0, tau)
  c.fill()
  c.globalAlpha = before
}

const miniatures: ((c: C, r: number) => void)[] = [
  // Aurelia: a banded giant between the two halves of its rings.
  (c, r) => {
    c.rotate(-0.3)
    const rings = (from: number, to: number) => {
      for (const [size, width, colour] of [[1.42, 0.13, '#b98a58'], [1.66, 0.17, '#f0c385'], [1.9, 0.06, '#8d6d55']] as const) {
        c.beginPath()
        c.ellipse(0, 0, r * size, r * size * 0.27, 0, from, to)
        c.strokeStyle = colour
        c.lineWidth = Math.max(0.6, r * width)
        c.stroke()
      }
    }
    rings(Math.PI, tau)
    c.save()
    ball(c, r, [[0, '#ffe9a8'], [0.45, '#f5a742'], [0.8, '#8a4a2b'], [1, '#33203b']])
    c.clip()
    c.globalAlpha *= 0.45
    c.strokeStyle = '#a3562a'
    c.lineWidth = r * 0.15
    for (const y of [-0.52, -0.12, 0.3, 0.68]) {
      c.beginPath()
      c.ellipse(0, y * r - r * 0.1, r * 1.1, r * 0.2, 0, 0, Math.PI)
      c.stroke()
    }
    c.restore()
    rings(0, Math.PI)
  },
  // Vesper: billows of violet gas around young stars.
  (c, r) => {
    for (const [x, y, size, colour, a] of [[-0.55, 0.12, 1.05, '#7a45d8', 0.9], [0.5, -0.18, 1.15, '#b45cf0', 0.85], [0.1, 0.42, 0.95, '#e070c8', 0.6], [-0.1, -0.45, 0.85, '#9a7dff', 0.8]] as const)
      glow(c, x * r, y * r, size * r, colour, a)
    for (const [x, y, size] of [[0.12, -0.12, 0.34], [-0.52, 0.22, 0.2], [0.62, 0.2, 0.17], [-0.2, -0.62, 0.15]]) glow(c, x * r, y * r, size * r, '#ffffff')
  },
  // Glacialis: a cluster of ice with a comet's tail.
  (c, r) => {
    const tail = c.createLinearGradient(0, 0, r * 2.1, -r * 0.85)
    tail.addColorStop(0, '#9beeffcc')
    tail.addColorStop(1, '#5fc8ff00')
    c.fillStyle = tail
    c.beginPath()
    c.moveTo(-r * 0.1, -r * 0.7)
    c.lineTo(r * 2.1, -r * 1.15)
    c.lineTo(r * 1.7, -r * 0.3)
    c.lineTo(r * 0.1, r * 0.6)
    c.fill()
    for (const [x, y, h, w, lean] of [[-0.38, 0.1, 0.85, 0.3, -0.35], [0.34, 0.12, 0.8, 0.3, 0.4], [0, 0, 1.12, 0.38, 0]]) {
      c.save()
      c.translate(x * r, y * r)
      c.rotate(lean)
      for (const [side, colour] of [[-1, '#e9fcff'], [1, '#58b4dc']] as const) {
        c.fillStyle = colour
        c.beginPath()
        c.moveTo(0, -h * r)
        c.lineTo(side * w * r, -h * r * 0.35)
        c.lineTo(side * w * r * 0.8, h * r * 0.5)
        c.lineTo(0, h * r * 0.8)
        c.fill()
      }
      c.restore()
    }
  },
  // The Abyss: a black hole with its disc passing in front.
  (c, r) => {
    c.rotate(-0.22)
    glow(c, 0, 0, r * 1.75, '#ff6a2e', 0.4)
    const disc = (from: number, to: number) => {
      for (const [size, width, colour] of [[1.75, 0.16, '#c23c1e'], [1.5, 0.22, '#ff7a35'], [1.22, 0.15, '#ffd9a0']] as const) {
        c.beginPath()
        c.ellipse(0, 0, r * size, r * size * 0.24, 0, from, to)
        c.strokeStyle = colour
        c.lineWidth = Math.max(0.6, r * width)
        c.stroke()
      }
    }
    disc(Math.PI, tau)
    c.beginPath()
    c.arc(0, 0, r * 0.86, 0, tau)
    c.fillStyle = '#04030a'
    c.fill()
    c.strokeStyle = '#ffc48a'
    c.lineWidth = Math.max(0.7, r * 0.11)
    c.stroke()
    disc(0, Math.PI)
  },
  // The Shell: dark plates around a white star, seen through the torn side.
  (c, r) => {
    c.rotate(-0.25)
    const x = r * 0.42, y = -r * 0.05
    glow(c, x, y, r * 1.5, '#8fb8ff', 0.75)
    const plates = c.createRadialGradient(x, y, r * 0.3, x, y, r * 1.5)
    plates.addColorStop(0, '#4f6088')
    plates.addColorStop(0.45, '#1b243b')
    plates.addColorStop(1, '#090e1c')
    c.fillStyle = plates
    c.beginPath()
    c.arc(0, 0, r, 0.75, -1.05)
    for (const [u, v] of [[0.36, -0.62], [0.12, -0.66], [0.16, -0.36], [-0.1, -0.24], [0.02, 0.06], [-0.04, 0.3], [0.3, 0.3], [0.36, 0.56], [0.58, 0.48]]) c.lineTo(u * r, v * r)
    c.closePath()
    c.fill()
    c.strokeStyle = '#6a82b0'
    c.lineWidth = Math.max(0.6, r * 0.06)
    c.beginPath()
    c.arc(0, 0, r * 0.97, 0.75, -1.05)
    c.stroke()
    c.strokeStyle = '#cfe1ff'
    c.lineWidth = Math.max(0.5, r * 0.045)
    c.beginPath()
    for (const [u, v, w, z] of [[-0.4, -0.3, -0.24, -0.96], [-0.4, -0.3, -0.98, -0.12], [-0.4, -0.3, -0.1, -0.24], [-0.4, -0.3, -0.34, 0.42], [-0.34, 0.42, -0.72, 0.68], [-0.34, 0.42, 0.3, 0.94]]) {
      c.moveTo(u * r, v * r)
      c.lineTo(w * r, z * r)
    }
    c.stroke()
    // Plates still adrift outside the opening.
    c.fillStyle = '#1b243b'
    for (const [u, v, size] of [[0.86, -0.62, 0.2], [1.02, 0.12, 0.15], [0.84, 0.42, 0.17]]) c.fillRect(u * r, v * r, size * r, size * r * 0.8)
    glow(c, x, y, r * 0.55, '#ffffff')
    glow(c, x, y, r * 0.3, '#ffffff')
  },
]

// Blend two #rrggbb colours.
function blend(a: string, b: string, t: number) {
  const part = (hex: string, i: number) => parseInt(hex.slice(i, i + 2), 16)
  return '#' + [1, 3, 5].map((i) => Math.round(part(a, i) + (part(b, i) - part(a, i)) * clamp(t)).toString(16).padStart(2, '0')).join('')
}

export function drawRouteMap(c: C, layout: RouteLayout, map: RouteMap, s: Flight) {
  const { stacked, rx, ry, place: size, label, small, names } = layout
  const next = (map.region + 1) % ROUTE.length
  const jumping = s.phase === 'ignition' || s.phase === 'tunnel'
  const arrival = ease(map.since / 0.3) * (1 - ease((map.since - 0.3) / 2.7))
  // Angles run clockwise from the right, and depth 1 is nearest.
  const angle = (leg: number) => HERE - turnTo(map.ring, leg) * LEG
  const from = angle(map.region), to = from - LEG
  const ship = from - turnTo(map.region, map.ship) * LEG
  const lane = (start: number, end: number, colour: string, thickness: number, blur: number) => {
    if (end >= start) return
    c.beginPath()
    c.ellipse(0, 0, rx, ry, 0, start, end, true)
    c.strokeStyle = c.shadowColor = colour
    c.lineWidth = thickness
    c.shadowBlur = blur
    c.stroke()
  }
  c.save()
  c.translate(0, layout.y)
  c.globalAlpha = 1
  c.shadowBlur = 0
  // A faint floor inside the ring gives the tilt away.
  c.save()
  c.scale(1, ry / rx)
  glow(c, 0, 0, rx * 1.1, '#2b7fa033')
  c.restore()
  const dashes = 48
  c.strokeStyle = '#6fb7d0'
  for (let i = 0; i < dashes; i++) {
    const a = (i / dashes) * tau + map.ring * LEG
    const depth = (Math.sin(a) + 1) / 2
    c.globalAlpha = 0.16 + 0.42 * depth
    c.lineWidth = 0.7 + 0.5 * depth
    c.beginPath()
    c.ellipse(0, 0, rx, ry, 0, a, a + (tau / dashes) * 0.62)
    c.stroke()
  }
  c.globalAlpha = 1
  // The lane to the next place: flown so far, then the charge ahead of the ship.
  const weight = Math.max(1, Math.min(1.4, rx / 75))
  lane(from, to, '#3f8fae', weight, 0)
  lane(from, ship, cyan, 1.4 * weight, 4)
  if (s.charge > 0 && s.phase !== 'exit' && s.phase !== 'recovery')
    lane(ship, ship + (to - ship) * s.charge, jumping ? placeColours[next] : gold, 1.8 * weight, 7)
  // Farthest first, so the near places cover the ring and each other.
  const places = ROUTE.map((_, i) => ({ i, a: angle(i) })).sort((p, q) => Math.sin(p.a) - Math.sin(q.a))
  for (const { i, a } of places) {
    const depth = (Math.sin(a) + 1) / 2
    const leg = turnTo(map.ring, i)
    const front = 1 - Math.min(1, Math.abs(leg))
    // The places at both ends of the lane stay bright. Phones have no room for the others.
    const main = clamp(leg < 0 ? 1 + leg : 2 - leg)
    if (stacked && main === 0) continue
    const r = size * (0.36 + 0.24 * depth + 0.4 * front) * (1 + 0.14 * arrival * front)
    c.save()
    c.translate(Math.cos(a) * rx, Math.sin(a) * ry - r * 0.55)
    c.shadowBlur = 0
    c.globalAlpha = Math.min(1, 0.4 + 0.25 * depth + 0.4 * main) * (stacked ? main : 1)
    if (front > 0) glow(c, 0, 0, r * 2.3, placeColours[i], (0.22 + 0.16 * arrival) * front)
    miniatures[i](c, r)
    c.restore()
  }
  c.save()
  c.translate(Math.cos(ship) * rx, Math.sin(ship) * ry)
  c.rotate(Math.atan2(-Math.cos(ship) * ry, Math.sin(ship) * rx))
  c.fillStyle = '#fff'
  c.shadowColor = jumping ? placeColours[next] : cyan
  c.shadowBlur = 6
  const r = size * 0.27
  c.beginPath()
  c.moveTo(r * 1.35, 0)
  c.lineTo(-r, r * 0.78)
  c.lineTo(-r * 0.45, 0)
  c.lineTo(-r, -r * 0.78)
  c.closePath()
  c.fill()
  c.restore()

  // "Here → next". On a jump the first name leaves and the second takes the middle, where it
  // becomes "here" on arrival. Then the next stop comes in beside it.
  const here = ROUTE[map.region].toUpperCase(), there = ROUTE[next].toUpperCase()
  const hereColour = blend(placeColours[map.region], cyan, ease((map.since - 1) / 2))
  const thereColour = blend(blend(steel, gold, s.phase === 'charge' || jumping ? s.charge * 2 : 0), placeColours[next], map.leaving * 1.5)
  const text = (value: string, x: number, y: number, colour: string, alpha: number) => {
    if (alpha <= 0.01) return
    c.globalAlpha = Math.min(1, alpha)
    c.fillStyle = colour
    c.fillText(value, x, y)
  }
  c.translate(0, -layout.y)
  c.shadowBlur = 0
  c.textBaseline = 'middle'
  c.font = `600 ${label}px monospace`
  if (stacked) {
    c.textAlign = 'center'
    text(here, 0, names, hereColour, 1 - map.leaving)
    c.font = `600 ${small}px monospace`
    text('→ ' + there, 0, names + label * 0.62 + small * 0.6, thereColour, map.ahead)
  } else {
    c.textAlign = 'left'
    const wide = c.measureText('M').width
    const a = here.length * wide, arrow = 3 * wide, b = there.length * wide
    const start = -(a + map.ahead * (arrow + b)) / 2
    // Slides the second name from its place in the line to the middle.
    const slide = ease(map.leaving) * (-b / 2 - (start + a + arrow))
    text(here, start + slide, names, hereColour, 1 - 2 * map.leaving)
    text(' → ', start + a + slide, names, '#6d95ab', map.ahead * (1 - map.leaving))
    text(there, start + a + arrow + slide, names, thereColour, map.ahead)
  }
  c.restore()
}

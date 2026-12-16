import { cockpitView } from './cockpit'
import { ROUTE, routeProgress, type Flight } from './flight'
import { drawResonance, type Resonance } from './resonance'
import { SIGNATURE_CENTER, signaturePaths } from '../signature'

const cyan = '#7cfcff',
  gold = '#ffbd66'
const tau = Math.PI * 2

// A transparent projection over the glass. Draw in CSS pixels, independently
// of the renderer's quality preset, so fine instrument markings stay legible.
export function projectHud(
  canvas: HTMLCanvasElement,
  width: number,
  height: number,
  s: Flight,
  reduced: boolean,
  resonance?: Resonance
) {
  const c = canvas.getContext('2d')
  if (!c) return
  const dpr = Math.min(1.5, window.devicePixelRatio)
  if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
  }
  c.setTransform(dpr, 0, 0, dpr, 0, 0)
  c.clearRect(0, 0, width, height)
  const scale = Math.min(height, width * 0.79)
  const radius = scale * 0.098
  const textSize = Math.max(9, scale * 0.014)
  const region = s.visibleRegion
  const line = (x: number, y: number, u: number, v: number) => {
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(u, v)
    c.stroke()
  }
  const arc = (r: number, a: number, b: number) => {
    c.beginPath()
    c.arc(0, 0, r, a, b)
    c.stroke()
  }
  const label = (value: string, x: number, y: number) => {
    c.fillStyle = cyan
    c.font = '600 ' + textSize + 'px monospace'
    c.textAlign = 'center'
    c.strokeStyle = '#06112ab8'
    c.lineWidth = 2.4
    c.strokeText(value, x, y)
    c.strokeStyle = cyan
    c.lineWidth = 1
    c.fillText(value, x, y)
  }
  c.translate(width * 0.5 - s.lookX * height * 0.017, height * 0.452 + s.lookY * height * 0.013)
  c.strokeStyle = cyan
  c.shadowBlur = 5
  c.shadowColor = '#07112f'
  c.globalAlpha = 0.91
  c.lineWidth = 1.3
  const mark = radius * 0.135
  line(-mark, 0, 0, -mark * 0.53)
  line(0, -mark * 0.53, mark, 0)
  line(0, -mark, 0, -mark * 1.52)
  for (const side of [-1, 1]) {
    const angle = side === 1 ? 0 : Math.PI
    arc(radius * 1.25, angle - 0.56, angle + 0.56)
    for (let i = -7; i <= 7; i++) {
      const a = angle + i * 0.073
      const len = i % 3 === 0 ? 1.42 : 1.34
      line(
        Math.cos(a) * radius * 1.28,
        Math.sin(a) * radius * 1.28,
        Math.cos(a) * radius * len,
        Math.sin(a) * radius * len
      )
    }
    const start = angle - 0.56 * side
    c.lineWidth = 2.4
    const end = start + side * 1.12 * Math.min(1, s.speed * 0.85)
    arc(radius * 1.18, Math.min(start, end), Math.max(start, end))
    c.lineWidth = 1
    line(side * radius * 0.27, 0, side * radius * 0.54, 0)
  }
  c.lineWidth = 1.5 + 2 * s.charge
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * tau - Math.PI * 0.5
    const on = i < s.charge * 40
    c.strokeStyle = on ? gold : cyan
    c.globalAlpha = on ? 0.95 : 0.32 + 0.25 * s.highMid
    arc(radius, a, a + tau * 0.018)
  }
  c.strokeStyle = cyan
  c.lineWidth = 1
  c.globalAlpha = 0.35 + 0.38 * s.highMid + 0.25 * s.ping
  for (let i = 0; i < 6; i++) {
    const t = (i + 1) / 7
    const h = t * t * height * 0.163 + mark * 1.2
    const w = height * 0.015 * t
    line(-w, h, 0, h - w * 0.44)
    line(0, h - w * 0.44, w, h)
  }
  c.globalAlpha = 0.84
  if (s.charge > 0.38)
    label(s.warp > 0.65 ? 'HYPERDRIVE' : 'DRIVE  ' + Math.round(s.charge * 100) + '%', 0, -radius * 1.24)
  for (const side of [-1, 1]) {
    const x = side * width * 0.26,
      y = height * 0.09
    const size = textSize * 0.45
    c.beginPath()
    c.moveTo(x, y - size)
    c.lineTo(x + size, y)
    c.lineTo(x, y + size)
    c.lineTo(x - size, y)
    c.closePath()
    c.stroke()
    line(x + side * size, y, x + side * size * 5, y)
    if (width > 630)
      label(
        side === 1 ? 'NAV  0' + (region + 1) : 'VEL  ' + Math.round(s.speed * 100),
        x,
        y + textSize * 2
      )
  }
  // Song structure on the glass, upper left. Structure is not read under reduced motion, and
  // narrow screens keep the glass clear for the relocated route map.
  if (resonance && !reduced && width > 740 && height >= 500) {
    const w = Math.min(width * 0.19, height * 0.36)
    drawResonance(c, resonance, -width * 0.33, -height * 0.31, w, w * 0.3, textSize)
  }
  // Binnacle display at the physical panel depth.
  c.setTransform(dpr, 0, 0, dpr, 0, 0)
  if (width <= 740 || height < 500) {
    // The stacked audio controls cover the console on narrow screens.
    c.translate(width - 92, 62)
    c.globalAlpha = 0.86
    c.fillStyle = '#07122b'
    c.beginPath()
    c.ellipse(0, 0, 78, 43, 0, 0, tau)
    c.fill()
    drawRoute(c, 58, 28, s, reduced)
  } else {
    const pixels = height / cockpitView.mapDepth
    c.translate(
      width * 0.5 - s.lookX * cockpitView.horizontal(width / height) * pixels,
      height * cockpitView.mapCenter + s.lookY * cockpitView.vertical * pixels
    )
    drawRoute(c, width * 0.064, Math.min(height * 0.041, width * 0.041), s, reduced)
    // The owner's signature in the lower corner of the right-hand display.
    drawSignature(c, height * 0.545, height * 0.026, height * 0.0105)
  }
}

function drawSignature(c: CanvasRenderingContext2D, x: number, y: number, unit: number) {
  c.save()
  c.translate(x, y)
  c.scale(unit, -unit)
  c.translate(-SIGNATURE_CENTER[0], -SIGNATURE_CENTER[1])
  c.globalAlpha = 0.8
  c.strokeStyle = '#c99bff'
  c.shadowColor = '#a46bff'
  c.shadowBlur = unit * 0.6
  c.lineWidth = 0.16
  c.lineCap = c.lineJoin = 'round'
  for (const path of signaturePaths) {
    c.beginPath()
    c.moveTo(path[0], path[1])
    for (let j = 2; j < path.length; j += 2) c.lineTo(path[j], path[j + 1])
    c.stroke()
  }
  c.restore()
}

const colors = ['#ffca65', '#ce94ff', '#86eaff', '#ff7845']

function destination(c: CanvasRenderingContext2D, index: number, r: number) {
  const color = colors[index]
  c.strokeStyle = c.fillStyle = c.shadowColor = color
  c.shadowBlur = r * 0.65
  c.lineWidth = Math.max(1, r * 0.18)
  function disc(x: number, y: number, size: number) {
    c.beginPath()
    c.arc(x * r, y * r, size * r, 0, tau)
    c.fill()
  }
  c.rotate(-0.35)
  if (index === 0) {
    disc(0, 0, 0.78)
    c.beginPath()
    c.ellipse(0, 0, r * 1.42, r * 0.34, 0, 0, tau)
    c.stroke()
  } else if (index === 1) {
    disc(-0.46, 0, 0.49)
    disc(0, -0.22, 0.68)
    disc(0.54, 0.08, 0.47)
    c.fillStyle = '#fff'
    disc(0.1, -0.25, 0.23)
    disc(-0.66, 0.76, 0.13)
    disc(0.94, -0.78, 0.15)
  } else if (index === 2) {
    disc(-0.33, 0, 0.58)
    for (const offset of [-0.4, 0, 0.4]) {
      c.beginPath()
      c.moveTo(-0.33 * r, offset * r)
      c.lineTo((1.45 - Math.abs(offset)) * r, offset * r)
      c.stroke()
    }
  } else {
    c.beginPath()
    c.arc(0, 0, r * 0.83, 0, tau)
    c.stroke()
    c.beginPath()
    c.moveTo(-1.36 * r, 0)
    c.lineTo(1.36 * r, 0)
    c.stroke()
  }
}

function drawRoute(c: CanvasRenderingContext2D, rx: number, ry: number, s: Flight, reduced: boolean) {
  c.save()
  c.globalAlpha = 1
  const r = Math.min(ry * 0.20, rx * 0.092)
  const angle = (leg: number) => Math.PI + leg * tau / ROUTE.length
  const progress = routeProgress(s)
  const start = angle(s.region)
  const end = angle(s.region + 1)
  // Leave space for the icons at both ends, including the ellipse's tight turns.
  const clearance = (a: number) => 3.2 * r / Math.hypot(rx * Math.sin(a), ry * Math.cos(a))
  const departure = start + clearance(start)
  const ship = departure + (end - clearance(end) - departure) * progress
  const track = (from: number, to: number, color: string, thickness: number) => {
    c.beginPath()
    c.ellipse(0, 0, rx, ry, 0, from, to)
    c.strokeStyle = c.shadowColor = color
    c.lineWidth = thickness
    c.stroke()
  }
  c.shadowBlur = 3
  track(0, tau, '#48778e', 1)
  track(start, ship, cyan, 1.6)
  if (s.charge > 0 && s.phase !== 'exit') track(ship, ship + (end - ship) * s.charge, gold, 2)
  const arrival = !reduced && s.phase === 'recovery' ? Math.sin(Math.PI * Math.min(1, s.elapsed / 1.6)) : 0
  for (let i = 0; i < ROUTE.length; i++) {
    c.save()
    c.translate(Math.cos(angle(i)) * rx, Math.sin(angle(i)) * ry)
    c.shadowBlur = 0
    c.beginPath()
    c.arc(0, 0, r * 1.48, 0, tau)
    c.fillStyle = '#08162c'
    c.fill()
    if (i === s.visibleRegion) {
      c.strokeStyle = cyan
      c.lineWidth = 1
      c.stroke()
    }
    destination(c, i, i === s.visibleRegion ? r * (1 + 0.38 * arrival) : r)
    c.restore()
  }
  c.save()
  c.translate(rx * Math.cos(ship), ry * Math.sin(ship))
  c.rotate(Math.atan2(ry * Math.cos(ship), -rx * Math.sin(ship)))
  c.fillStyle = '#fff'
  c.shadowColor = cyan
  c.beginPath()
  c.moveTo(r, 0)
  c.lineTo(-r, r * 0.74)
  c.lineTo(-r * 0.48, 0)
  c.lineTo(-r, -r * 0.74)
  c.closePath()
  c.fill()
  c.restore()
  const size = Math.max(8, Math.min(rx * 0.18, ry * 0.37))
  if (ry >= 20) {
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = '600 ' + size + 'px monospace'
    c.shadowColor = '#07112f'
    c.fillStyle = arrival > 0 ? '#fff' : cyan
    c.fillText(ROUTE[s.visibleRegion].toUpperCase(), 0, -size * 0.54)
    c.font = '600 ' + Math.max(8, size * 0.76) + 'px monospace'
    c.fillStyle = s.charge > 0 ? gold : '#98bed3'
    c.fillText(s.phase.toUpperCase(), 0, size * 0.56)
  }
  c.restore()
}

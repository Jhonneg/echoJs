import { cockpitView, routeLayout } from './cockpit'
import type { Flight } from './flight'
import { drawResonance, type Resonance } from './resonance'
import { drawRouteMap, type RouteMap } from './routeMap'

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
  map: RouteMap,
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
  // Song structure on the glass, in the gap above Aurelia's planet. Structure is not read under reduced motion, and
  // small screens keep the glass clear.
  if (resonance && !reduced && width > 740 && height >= 500) {
    const w = Math.min(width * 0.12, height * 0.22)
    drawResonance(c, resonance, -width * 0.285, -height * 0.405, w, w * 0.3, textSize)
  }
  // Binnacle display at the physical panel depth.
  c.setTransform(dpr, 0, 0, dpr, 0, 0)
  const pixels = height / cockpitView.mapDepth
  c.translate(
    width * 0.5 - s.lookX * cockpitView.horizontal(width / height) * pixels,
    height * cockpitView.mapCenter + s.lookY * cockpitView.vertical * pixels
  )
  const route = routeLayout(width, height)
  drawRouteMap(c, route, map, s)
}

// What is on. Each broadcast is drawn once into a 640 × 480 picture; static is made in the
// screen shader. All of it is invented for ECHO.
import { letterPath } from './lettering.ts'

export const channels = ['static', 'commercial', 'midnight'] as const
export type Channel = typeof channels[number]
export const channelNames: Record<Channel, string> = { static: 'static', commercial: 'a commercial', midnight: 'a late-night cartoon' }
export const nextChannel = (now: Channel): Channel => channels[(channels.indexOf(now) + 1) % channels.length]

const W = 640, H = 480
type Pen = CanvasRenderingContext2D

function seeded(seed: number) {
  return () => {
    seed = seed + 0x6d2b79f5 | 0
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed)
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
    return ((t ^ t >>> 14) >>> 0) / 4294967296
  }
}
function fade(pen: Pen, x0: number, y0: number, x1: number, y1: number, stops: [number, string][]) {
  const g = pen.createLinearGradient(x0, y0, x1, y1)
  for (const [at, color] of stops) g.addColorStop(at, color)
  return g
}
function glow(pen: Pen, x: number, y: number, r: number, stops: [number, string][]) {
  const g = pen.createRadialGradient(x, y, 0, x, y, r)
  for (const [at, color] of stops) g.addColorStop(at, color)
  pen.fillStyle = g
  pen.fillRect(x - r, y - r, 2 * r, 2 * r)
}
function shape(pen: Pen, path: string, fill: string | CanvasGradient) {
  pen.fillStyle = fill
  pen.fill(new Path2D(path))
}
function letters(pen: Pen, text: string, x: number, y: number, height: number, weight: number, color: string | CanvasGradient, gap = weight * 1.35, middle = true) {
  const width = letterPath(text, 0, 0, height, gap).width
  const { path } = letterPath(text, middle ? x - width / 2 : x, y, height, gap)
  pen.lineCap = pen.lineJoin = 'round'
  pen.lineWidth = weight
  pen.strokeStyle = color
  pen.stroke(path)
}

function commercial(pen: Pen) {
  // Sunburst.
  pen.fillStyle = '#ff5a1f'
  pen.fillRect(0, 0, W, H)
  const cx = 172, cy = 252
  for (let i = 0; i < 18; i++) {
    const a = i / 18 * 2 * Math.PI + .09, b = a + Math.PI / 18
    pen.beginPath()
    pen.moveTo(cx, cy)
    pen.lineTo(cx + 800 * Math.cos(a), cy + 800 * Math.sin(a))
    pen.lineTo(cx + 800 * Math.cos(b), cy + 800 * Math.sin(b))
    pen.fillStyle = '#ffc21a'
    pen.fill()
  }
  glow(pen, cx, cy, 330, [[0, '#fff6c8'], [.35, 'rgba(255,236,140,.75)'], [1, 'rgba(255,200,40,0)']])
  // Halftone dots grow toward the lower right corner.
  pen.fillStyle = 'rgba(214,20,64,.8)'
  for (let y = 0; y < 34; y++) for (let x = 0; x < 45; x++) {
    const px = x * 15 + (y % 2) * 7.5, py = y * 15, r = 8.6 * Math.max(0, (px / W * .55 + py / H * .75) - .62) * 1.7
    if (r > .5) { pen.beginPath(); pen.arc(px, py, Math.min(r, 9), 0, 7); pen.fill() }
  }

  // Splash behind the can.
  const random = seeded(5)
  pen.fillStyle = '#ffffff'
  pen.beginPath()
  for (let i = 0; i <= 44; i++) {
    const a = i / 44 * 2 * Math.PI, r = (i % 2 ? 118 + random() * 18 : 158 + random() * 62)
    const x = cx + r * .92 * Math.cos(a), y = cy + r * Math.sin(a)
    if (i) pen.quadraticCurveTo(cx + 128 * Math.cos(a - .07), cy + 134 * Math.sin(a - .07), x, y)
    else pen.moveTo(x, y)
  }
  pen.fill()
  for (let i = 0; i < 26; i++) {
    const a = random() * 7, r = 190 + random() * 70
    pen.beginPath()
    pen.arc(cx + r * Math.cos(a), cy + r * .95 * Math.sin(a), 2 + random() * 8, 0, 7)
    pen.fill()
  }

  // The can, leaning into its own orbit.
  pen.save()
  pen.translate(cx, cy)
  pen.rotate(-.17)
  pen.scale(.94, .94)
  const orbit = (from: number, to: number) => {
    pen.lineCap = 'butt'
    for (const [color, width] of [['#141052', 21], ['#26d9f2', 12], ['#d6fbff', 3.5]] as const) {
      pen.beginPath()
      pen.ellipse(0, 6, 152, 41, .12, from, to)
      pen.lineWidth = width
      pen.strokeStyle = color
      pen.stroke()
    }
  }
  orbit(Math.PI, 2 * Math.PI)
  const body = 'M-68-126Q-68-138-56-144L56-144Q68-138 68-126V128Q66 142 52 148Q0 160-52 148Q-66 142-68 128Z'
  pen.lineJoin = 'round'
  pen.strokeStyle = '#141052'
  pen.lineWidth = 11
  pen.stroke(new Path2D(body))
  shape(pen, body, fade(pen, -68, 0, 68, 0, [[0, '#1a1690'], [.2, '#3b35f0'], [.34, '#8d8bff'], [.44, '#4038f5'], [.8, '#221bb0'], [1, '#120d66']]))
  pen.save()
  pen.clip(new Path2D(body))
  shape(pen, 'M-80 62Q-30 30 10 56T84 40V170H-80Z', fade(pen, -68, 0, 68, 0, [[0, '#a8123c'], [.3, '#ff5f7d'], [.42, '#ff2f58'], [1, '#8a0c30']]))
  shape(pen, 'M-80 52Q-30 20 10 46T84 30V42Q50 72 10 58T-80 64Z', '#fff3cf')
  pen.restore()
  const metal = fade(pen, -60, 0, 60, 0, [[0, '#6b7188'], [.3, '#ffffff'], [.5, '#a9b0c4'], [.75, '#eef1f8'], [1, '#5c6178']])
  shape(pen, 'M-56-144Q0-160 56-144Q62-134 66-128Q0-114-66-128Q-62-134-56-144Z', metal)
  shape(pen, 'M-44-146Q0-157 44-146Q0-135-44-146Z', '#444a63')
  shape(pen, 'M-60 138Q0 152 60 138Q56 147 52 149Q0 160-52 149Q-56 147-60 138Z', metal)
  pen.save()
  pen.rotate(-Math.PI / 2)
  letters(pen, 'BIDU', 6, -31, 62, 25, '#141052', 23)
  letters(pen, 'BIDU', 6, -31, 62, 14, '#ffd21f', 34)
  pen.restore()
  shape(pen, 'M-50-108Q-46-114-42-108V112Q-46 122-50 112Z', 'rgba(255,255,255,.75)')
  orbit(-.02, Math.PI + .02)
  // The satellite from the Nocturne sign.
  pen.fillStyle = '#141052'
  pen.beginPath(); pen.arc(136, 40, 20, 0, 7); pen.fill()
  pen.fillStyle = '#ff2f58'
  pen.beginPath(); pen.arc(136, 40, 14, 0, 7); pen.fill()
  pen.fillStyle = '#ffd3dc'
  pen.beginPath(); pen.arc(131, 35, 4.5, 0, 7); pen.fill()
  pen.restore()

  // The shout.
  pen.save()
  pen.translate(452, 128)
  pen.rotate(-.09)
  pen.scale(.76, .8)
  pen.transform(1, 0, -.12, 1, 0, 0)
  for (let i = 15; i >= 0; i--) letters(pen, 'BIDU', i * .9, -72 + i, 104, 44, i ? '#8f0d3c' : '#141052', 40)
  letters(pen, 'BIDU', 0, -72, 104, 31, fade(pen, 0, -80, 0, 40, [[0, '#ffffff'], [.42, '#fff2a8'], [.5, '#ffb400'], [1, '#ffe14d']]), 53)
  for (let i = 9; i >= 0; i--) letters(pen, 'COLA', i * .9 - 34, 70 + i, 50, 25, i ? '#8f0d3c' : '#141052', 24)
  letters(pen, 'COLA', -34, 70, 50, 15, '#ffffff', 34)
  pen.restore()

  // Price.
  pen.save()
  pen.translate(526, 340)
  pen.rotate(.14)
  const burst = (r: number, color: string) => {
    pen.beginPath()
    for (let i = 0; i < 32; i++) {
      const a = i / 32 * 2 * Math.PI, d = i % 2 ? r * .82 : r
      pen.lineTo(d * Math.cos(a) * 1.1, d * Math.sin(a))
    }
    pen.fillStyle = color
    pen.fill()
  }
  burst(92, '#141052')
  burst(82, '#26e0f5')
  letters(pen, 'ONLY', 0, -48, 20, 7, '#141052', 9)
  letters(pen, '99', -14, -14, 52, 16, '#141052', 24)
  letters(pen, 'C', 52, -12, 20, 7, '#141052')
  pen.lineWidth = 5
  pen.beginPath(); pen.moveTo(52, -19); pen.lineTo(52, 15); pen.stroke()
  pen.restore()

  // Ticker.
  pen.fillStyle = '#141052'
  pen.fillRect(0, 432, W, 48)
  pen.fillStyle = '#ff2f58'
  pen.fillRect(0, 428, W, 6)
  letters(pen, 'TASTE THE SIGNAL!', W / 2, 447, 19, 6, '#fff3cf', 11)
}

function midnight(pen: Pen) {
  const random = seeded(21)
  pen.fillStyle = fade(pen, 0, 0, 0, 400, [[0, '#0b0a3a'], [.34, '#2a1a86'], [.6, '#8d2fb8'], [.8, '#ff5a9e'], [1, '#ffb27a']])
  pen.fillRect(0, 0, W, H)
  pen.fillStyle = '#fff'
  for (let i = 0; i < 90; i++) {
    pen.globalAlpha = .25 + random() * .7
    const r = random() > .9 ? 1.8 : .9
    pen.fillRect(random() * W, random() * 210, r, r)
  }
  pen.globalAlpha = 1
  // Moon.
  glow(pen, 408, 214, 260, [[0, 'rgba(180,240,255,.7)'], [.4, 'rgba(120,170,255,.28)'], [1, 'rgba(90,90,255,0)']])
  pen.beginPath(); pen.arc(408, 214, 112, 0, 7)
  pen.fillStyle = fade(pen, 340, 110, 470, 320, [[0, '#ffffff'], [.5, '#d3f4ff'], [1, '#86c4ff']])
  pen.fill()
  pen.fillStyle = 'rgba(110,160,235,.35)'
  for (const [x, y, r] of [[372, 178, 20], [440, 158, 11], [452, 236, 27], [396, 262, 13], [352, 232, 9], [416, 206, 7]]) { pen.beginPath(); pen.arc(x, y, r, 0, 7); pen.fill() }
  // Cel-painted cloud banks, each with one lit edge.
  const bank = (y: number, size: number, base: string, lit: string) => {
    for (const [color, lift] of [[lit, 0], [base, 7]] as const) {
      const puffs = seeded(Math.round(y))
      pen.fillStyle = color
      pen.beginPath()
      for (let x = -40; x < W + 60; x += size * .62) {
        const r = size * (.45 + puffs() * .62)
        pen.moveTo(x + r, y + lift)
        pen.arc(x + lift * .5, y + lift + puffs() * 12, r, 0, 7)
      }
      pen.rect(0, y + lift, W, H)
      pen.fill()
    }
  }
  bank(322, 46, '#6a2ba4', '#ff9ac4')
  bank(356, 36, '#451f86', '#ff6fae')

  // City, far then near.
  const city = (base: number, low: number, high: number, color: string, windows: string, chance: number) => {
    for (let x = -10; x < W;) {
      const w = 18 + random() * 40, h = low + random() * (high - low)
      pen.fillStyle = color
      pen.fillRect(x, base - h, w + 1, h + 200)
      if (random() > .7) pen.fillRect(x + w * .4, base - h - 24, 2.5, 24)
      pen.fillStyle = windows
      for (let wy = base - h + 8; wy < base + 60; wy += 9) for (let wx = x + 4; wx < x + w - 5; wx += 8) if (random() < chance) pen.fillRect(wx, wy, 4, 4)
      x += w + (random() > .75 ? 7 : 0)
    }
  }
  city(384, 20, 92, '#2c1768', 'rgba(255,190,220,.75)', .16)
  city(428, 14, 76, '#160c42', '#6ff2ff', .13)

  // Power lines carry the eye across.
  const line = (x0: number, y0: number, x1: number, y1: number, sag: number, w: number) => {
    pen.beginPath(); pen.moveTo(x0, y0); pen.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + sag, x1, y1)
    pen.lineWidth = w; pen.strokeStyle = '#0a0628'; pen.stroke()
  }
  pen.lineCap = 'round'
  pen.fillStyle = '#0a0628'
  pen.fillRect(556, 34, 13, 460)
  for (const [y, half] of [[62, 62], [96, 50], [150, 34]]) {
    pen.fillRect(562 - half, y, half * 2, 7)
    for (const s of [-1, -.55, .55, 1]) pen.fillRect(562 + s * (half - 5) - 3, y - 11, 6, 12)
  }
  pen.fillRect(572, 166, 26, 46)
  pen.fillRect(566, 178, 10, 5)
  for (const [y, half, to] of [[52, 58, -30], [52, 30, -6], [52, -30, 14], [52, -58, 34], [86, 46, 74], [86, -46, 98], [140, 30, 156]]) {
    line(562 + half, y, -20, to + 40, 58, 2.4)
    line(562 + half, y, 680, y - 26, 10, 2.4)
  }
  // Birds on the lowest wire.
  for (const [x, y] of [[262, 209], [284, 209], [334, 206]]) shape(pen, `M${x} ${y}q-3-13 6-15q3-6 8-2l5 2l-5 1q1 9-6 14l-6 9z`, '#0a0628')

  // A girl on a roof, seen from behind, waiting for an answer.
  shape(pen, 'M0 424L640 408V480H0Z', '#070420')
  pen.strokeStyle = '#070420'
  for (let x = -6; x < W; x += 46) { pen.lineWidth = 4; pen.beginPath(); pen.moveTo(x, 430); pen.lineTo(x, 372 - x * .02); pen.stroke() }
  for (const y of [373, 396]) { pen.lineWidth = 4.5; pen.beginPath(); pen.moveTo(-5, y); pen.lineTo(645, y - 13); pen.stroke() }
  const figure = 'M172 238C150 238 137 254 137 275C137 290 134 304 128 318C138 318 144 314 148 309C151 316 156 320 161 322L160 331C146 335 136 340 133 351L122 398C120 404 124 408 129 406L140 372L139 392L124 430H219L204 392L203 372L214 406C219 408 223 404 221 398L210 351C207 340 197 335 183 331L182 322C190 320 196 314 199 306C208 312 221 311 230 304C216 302 208 292 207 275C207 253 194 238 172 238Z'
  pen.save()
  pen.shadowColor = '#9be8ff'
  pen.shadowBlur = 9
  pen.shadowOffsetX = 3
  pen.shadowOffsetY = -2
  shape(pen, figure, '#9be8ff')
  pen.restore()
  pen.save()
  pen.translate(-2.6, 1.8)
  shape(pen, figure, '#0c0730')
  pen.restore()
  shape(pen, 'M143 428L146 476H160L163 428ZM181 428L184 476H198L200 428Z', '#0c0730')
  // One lock held by a clip, lifted by the wind; her scarf goes with it.
  shape(pen, 'M205 280C214 294 214 316 224 336C230 330 229 312 222 296C219 288 213 280 205 280Z', '#0c0730')
  pen.fillStyle = '#ff5a9e'
  pen.fillRect(203, 281, 13, 4)
  pen.fillRect(204, 287, 12, 4)
  shape(pen, 'M154 324C164 331 180 331 190 323L192 333C216 330 236 342 262 332C248 348 226 350 198 344C182 344 164 342 152 334Z', '#ff3d7f')
  shape(pen, 'M154 324C164 331 180 331 190 323L191 327C178 335 164 334 153 329Z', '#ffa1c0')

  // Subtitle.
  letters(pen, 'IS ANYONE STILL', W / 2 + 84, 402, 18, 11, '#070420', 6.5)
  letters(pen, 'IS ANYONE STILL', W / 2 + 84, 402, 18, 4.6, '#ffe65c', 12.9)
  letters(pen, 'OUT THERE?', W / 2 + 84, 434, 18, 11, '#070420', 6.5)
  letters(pen, 'OUT THERE?', W / 2 + 84, 434, 18, 4.6, '#ffe65c', 12.9)
}

const broadcasts: Record<Exclude<Channel, 'static'>, (pen: Pen) => void> = { commercial, midnight }
export type Quarters = [number, number, number][]
// Static is a little cold and the same all over.
export const staticLight: Quarters = Array.from({ length: 4 }, () => [.25, .285, .33])

export interface Broadcast { picture: HTMLCanvasElement, light: Quarters }
export function tune(channel: Exclude<Channel, 'static'>): Broadcast {
  const picture = document.createElement('canvas')
  picture.width = W
  picture.height = H
  const pen = picture.getContext('2d')!
  broadcasts[channel](pen)
  return { picture, light: quarters(pen.getImageData(0, 0, W, H).data, W, H) }
}

// How much light, and what colour, each quarter of a picture gives the room: tl, tr, bl, br.
export function quarters(pixels: Uint8ClampedArray, width: number, height: number): Quarters {
  const sums = Array.from({ length: 4 }, () => [0, 0, 0, 0])
  for (let y = 2; y < height; y += 5) for (let x = 2; x < width; x += 5) {
    const sum = sums[(y < height / 2 ? 0 : 2) + (x < width / 2 ? 0 : 1)], at = 4 * (y * width + x)
    for (let c = 0; c < 3; c++) sum[c] += (pixels[at + c] / 255) ** 2.2
    sum[3]++
  }
  return sums.map(([r, g, b, n]) => [r / n, g / n, b / n])
}

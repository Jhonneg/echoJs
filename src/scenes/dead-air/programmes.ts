// What is on. Every programme is drawn live into one 640 × 480 picture from layers painted
// once, and every programme gives the same instrument the same kind of job: bass moves the big
// thing, mids move shapes and colours, treble adds the sparks. All of it is invented for ECHO.
import { letterPath } from './lettering.ts'
import type { Programme, Signal } from './signal.ts'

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
function disc(pen: Pen, x: number, y: number, r: number, color: string | CanvasGradient) {
  pen.fillStyle = color
  pen.beginPath()
  pen.arc(x, y, Math.max(0, r), 0, 7)
  pen.fill()
}
function letters(pen: Pen, text: string, x: number, y: number, height: number, weight: number, color: string | CanvasGradient, gap = weight * 1.35, middle = true) {
  const width = letterPath(text, 0, 0, height, gap).width
  const { path } = letterPath(text, middle ? x - width / 2 : x, y, height, gap)
  pen.lineCap = pen.lineJoin = 'round'
  pen.lineWidth = weight
  pen.strokeStyle = color
  pen.stroke(path)
}


// A layer painted once.
function layer(width: number, height: number, paint: (pen: Pen) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  paint(canvas.getContext('2d')!)
  return canvas
}
// Draw a layer about its middle.
function stamp(pen: Pen, picture: HTMLCanvasElement, x: number, y: number, sx = 1, sy = sx, turn = 0) {
  pen.save()
  pen.translate(x, y)
  pen.rotate(turn)
  pen.scale(sx, sy)
  pen.drawImage(picture, -picture.width / 2, -picture.height / 2)
  pen.restore()
}
type Show = (pen: Pen, s: Signal, time: number, dt: number) => void
const TAU = 2 * Math.PI
const wave = (t: number, k: number) => Math.sin(t * (.7 + k * .37) + k * 2.4)

// ---------------------------------------------------------------------------------------------
// BIDU Cola. The can jumps on kicks, the price pops on snares, bubbles rise with the treble.
function commercial(): Show {
  const cx = 172, cy = 252
  const dots = layer(W, H, pen => {
    // Halftone dots grow toward the lower right corner.
    pen.fillStyle = 'rgba(214,20,64,.8)'
    for (let y = 0; y < 34; y++) for (let x = 0; x < 45; x++) {
      const px = x * 15 + (y % 2) * 7.5, py = y * 15, r = 8.6 * Math.max(0, (px / W * .55 + py / H * .75) - .62) * 1.7
      if (r > .5) { pen.beginPath(); pen.arc(px, py, Math.min(r, 9), 0, 7); pen.fill() }
    }
  })
  const splash = layer(480, 480, pen => {
    pen.translate(240 - cx, 240 - cy)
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
  })
  const can = layer(380, 400, pen => {
    pen.translate(190 - cx, 200 - cy)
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
  })
  const shout = layer(420, 300, pen => {
    pen.translate(210 - 452, 150 - 128)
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
  })
  const price = layer(230, 220, pen => {
    pen.translate(115 - 526, 110 - 340)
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
  })
  const line = 'TASTE THE SIGNAL!    BIDU COLA    NOW WITH MORE BASS!    '
  const ticker = layer(1240, 40, pen => letters(pen, line, 0, 10, 19, 6, '#fff3cf', 11, false))
  const length = letterPath(line, 0, 0, 19, 11).width + 11
  const suits = [['#ff5a1f', '#ffc21a'], ['#ff2f6d', '#ffd84a'], ['#0fa9c9', '#ffe14d'], ['#6a2be0', '#ff7ac0']]
  const bubbles = Array.from({ length: 34 }, () => ({ x: 0, y: -50, r: 0, v: 0 }))
  let ticks = 0, next = 0, turn = 0
  return (pen, s, _time, dt) => {
    turn += dt * (.08 + .5 * s.mid + 1.2 * s.build)
    const [base, ray] = suits[Math.floor(s.beats / 16) % suits.length]
    pen.fillStyle = base
    pen.fillRect(0, 0, W, H)
    pen.fillStyle = ray
    pen.beginPath()
    for (let i = 0; i < 18; i++) {
      const a = i / 18 * TAU + turn, half = Math.PI / 36 * (1 + .5 * s.bass)
      pen.moveTo(cx, cy)
      pen.lineTo(cx + 800 * Math.cos(a - half), cy + 800 * Math.sin(a - half))
      pen.lineTo(cx + 800 * Math.cos(a + half), cy + 800 * Math.sin(a + half))
    }
    pen.fill()
    glow(pen, cx, cy, 290 + 70 * s.bass, [[0, '#fff6c8'], [.35, 'rgba(255,236,140,.75)'], [1, 'rgba(255,200,40,0)']])
    pen.drawImage(dots, 0, 0)
    const jump = s.kick
    stamp(pen, splash, cx, cy, .82 + .3 * jump, .82 + .3 * jump, .25 * wave(s.clock, 1) + .2 * s.beats)
    for (; ticks < s.ticks; ticks++) for (let i = 0; i < 3; i++) {
      next = (next + 1) % bubbles.length
      bubbles[next] = { x: 20 + (next * 97 + ticks * 53) % 600, y: 440, r: 5 + (next * 7) % 13, v: 170 + (next * 31) % 150 }
    }
    for (const b of bubbles) if (b.y > -30) {
      b.y -= b.v * dt
      const x = b.x + 9 * Math.sin(b.y * .03 + b.r)
      disc(pen, x, b.y, b.r, 'rgba(255,255,255,.5)')
      pen.lineWidth = 2.5
      pen.strokeStyle = '#fff'
      pen.stroke()
      disc(pen, x - b.r * .35, b.y - b.r * .35, b.r * .26, '#fff')
    }
    // Squash as it lands, stretch as it jumps.
    stamp(pen, can, cx, cy - 24 * jump, 1 - .06 * jump + .03 * s.bass, 1 + .12 * jump, .05 * wave(s.clock, 2) + .12 * s.snare * (s.claps % 2 ? 1 : -1))
    stamp(pen, shout, 452, 128, 1 + .1 * s.kick + .05 * s.bass, 1 + .07 * s.kick + .05 * s.bass, .03 * wave(s.clock, 3))
    stamp(pen, price, 526, 334, 1 + .28 * s.snare, 1 + .28 * s.snare, .1 * wave(s.clock, 4) + .2 * s.snare)
    pen.fillStyle = '#141052'
    pen.fillRect(0, 432, W, 48)
    pen.fillStyle = '#ff2f58'
    pen.fillRect(0, 428, W, 6)
    const x = -(s.clock * 60 % length)
    pen.drawImage(ticker, x, 437)
    pen.drawImage(ticker, x + length, 437)
  }
}

// ---------------------------------------------------------------------------------------------
// A poster that rearranges itself. Kicks turn tiles, snares swap them, the big disc is the bass.
const posters = [
  ['#f3ead6', '#e63b2e', '#1d3fbb', '#f6b51e', '#16151a'],
  ['#ffd9e0', '#ff4f7b', '#1b1464', '#23c4c0', '#fff7ec'],
  ['#12263a', '#ff7a3d', '#f4e8c1', '#2fbf9b', '#f2c230'],
  ['#f7efe0', '#7b2ff7', '#ff5c39', '#0fb5a5', '#1c1033'],
] as const
function shapes(): Show {
  const size = 128, across = 5, down = 4
  const tiles = Array.from({ length: across * down }, (_, i) => ({ kind: i * 7 % 6, color: 1 + i * 3 % 4, back: i * 5 % 4, turn: i % 4, from: i % 4, age: 9 }))
  const random = seeded(8)
  let beats = 0, claps = 0
  return (pen, s, _time, dt) => {
    const ink = posters[Math.floor(s.beats / 32) % posters.length]
    for (; beats < s.beats; beats++) for (let i = 0; i < 5; i++) {
      const t = tiles[Math.floor(random() * tiles.length)]
      if (t.age > .3) { t.from = t.turn; t.turn++; t.age = 0 }
    }
    for (; claps < s.claps; claps++) for (let i = 0; i < 3; i++) {
      const t = tiles[Math.floor(random() * tiles.length)]
      t.kind = Math.floor(random() * 6)
      t.color = 1 + Math.floor(random() * 4)
    }
    pen.fillStyle = ink[0]
    pen.fillRect(0, 0, W, H)
    tiles.forEach((t, i) => {
      t.age += dt
      const move = 1 - (1 - Math.min(1, t.age / .28)) ** 3, h = size / 2, color = ink[t.color], other = ink[t.back === t.color ? 0 : t.back]
      pen.save()
      pen.translate((i % across) * size + h, Math.floor(i / across) * size + h - 16)
      pen.fillStyle = other
      pen.fillRect(-h, -h, size + .6, size + .6)
      pen.rotate((t.from + (t.turn - t.from) * move) * Math.PI / 2)
      pen.fillStyle = pen.strokeStyle = color
      pen.beginPath()
      if (t.kind === 0) { pen.moveTo(-h, -h); pen.arc(-h, -h, size, 0, Math.PI / 2); pen.fill() }
      else if (t.kind === 1) { pen.moveTo(-h, h); pen.lineTo(h, h); pen.lineTo(h, -h); pen.fill() }
      else if (t.kind === 2) {
        // Stripes thicken with the mids.
        for (let k = 0; k < 4; k++) pen.rect(-h, -h + k * 32 + 4, size, 9 + 17 * s.mid)
        pen.fill()
      } else if (t.kind === 3) {
        // Rings from one corner.
        pen.lineWidth = 9 + 7 * s.mid
        for (let k = 1; k < 5; k++) { pen.beginPath(); pen.arc(-h, h, k * 28 - 8, -Math.PI / 2, 0); pen.stroke() }
      } else if (t.kind === 4) {
        // Dots are the treble.
        const r = 4 + 8 * s.high + 5 * s.hat
        for (let k = 0; k < 16; k++) { const x = (k % 4 - 1.5) * 32, y = (Math.floor(k / 4) - 1.5) * 32; pen.moveTo(x + r, y); pen.arc(x, y, r, 0, 7) }
        pen.fill()
      } else { pen.arc(0, h, h, Math.PI, TAU); pen.arc(0, 0, h, Math.PI, TAU); pen.fill() }
      pen.restore()
    })
    // The bass, front and centre.
    const r = 78 + 56 * s.bass + 24 * s.kick
    disc(pen, 320, 240, r + 14, ink[0])
    disc(pen, 320, 240, r, ink[1])
    pen.save()
    pen.beginPath()
    pen.arc(320, 240, r, 0, 7)
    pen.clip()
    pen.translate(320, 240)
    pen.rotate(s.clock * .5)
    pen.fillStyle = ink[4]
    pen.fillRect(-r, 0, 2 * r, r)
    pen.restore()
    pen.save()
    pen.translate(320, 240)
    pen.rotate(-s.clock * .8 - s.claps * Math.PI / 4)
    const k = 24 + 26 * s.snare + 14 * s.mid
    pen.fillStyle = ink[3]
    pen.fillRect(-k, -k, 2 * k, 2 * k)
    pen.restore()
    // Six bands along a turning belt.
    for (let i = 0; i < 18; i++) {
      const a = i / 18 * TAU + s.clock * .35, reach = r + 24, long = 6 + 44 * s.bands[i % 6]
      pen.beginPath()
      pen.moveTo(320 + reach * Math.cos(a), 240 + reach * Math.sin(a))
      pen.lineTo(320 + (reach + long) * Math.cos(a), 240 + (reach + long) * Math.sin(a))
      pen.lineWidth = 13
      pen.lineCap = 'round'
      pen.strokeStyle = ink[2]
      pen.stroke()
    }
  }
}

// ---------------------------------------------------------------------------------------------
// Flying through the set. Every kick sends a bright gate down the tunnel.
function tunnel(): Show {
  const gates: { z: number, power: number }[] = []
  const stars = Array.from({ length: 60 }, (_, i) => ({ a: i * 2.399, r: .5 + (i * 37 % 100) / 90, z: i / 60, lit: 0 }))
  let beats = 0, ticks = 0, far = 0, since = 1
  const gate = (pen: Pen, z: number, twist: number, corners: number, hue: number, light: number, width: number) => {
    const k = 1 / Math.max(.04, z), x = 320 + 46 * Math.sin(twist * .7) * (1 - 1 / k * .6), y = 240 + 32 * Math.cos(twist * .9) * (1 - 1 / k * .6)
    pen.beginPath()
    for (let i = 0; i <= corners; i++) {
      const a = i / corners * TAU + twist + (1 - z) * .9
      pen.lineTo(x + 62 * k * Math.cos(a), y + 52 * k * Math.sin(a))
    }
    pen.closePath()
    pen.lineJoin = 'round'
    pen.strokeStyle = `hsla(${hue},100%,58%,${light * .3})`
    pen.lineWidth = width * k * 3.4
    pen.stroke()
    pen.strokeStyle = `hsla(${hue},100%,${62 + 26 * light}%,${light})`
    pen.lineWidth = width * k
    pen.stroke()
  }
  return (pen, s, _time, dt) => {
    // Rings and gates each pass any one spot fewer than three times a second.
    far += dt * Math.min(2.4, .5 + 1.3 * s.level + 1.6 * s.build + .5 * s.energy)
    since += dt
    const hue = 285 + 55 * Math.sin(s.clock * .21) + 40 * s.drop, twist = s.clock * .22, corners = [4, 6, 3, 8][Math.floor(s.beats / 32) % 4]
    pen.fillStyle = '#05021a'
    pen.fillRect(0, 0, W, H)
    glow(pen, 320, 240, 250 + 180 * s.bass, [[0, `hsla(${hue + 40},100%,${60 + 20 * s.bass}%,${.55 + .4 * s.bass})`], [.3, `hsla(${hue},100%,45%,.42)`], [1, 'rgba(20,0,60,0)']])
    pen.globalCompositeOperation = 'lighter'
    // Rails run from the far end to the corners.
    for (let i = 0; i < corners * 2; i++) {
      const a = i / (corners * 2) * TAU + twist
      pen.beginPath()
      pen.moveTo(320 + 26 * Math.cos(a + .85), 240 + 22 * Math.sin(a + .85))
      pen.quadraticCurveTo(320 + 160 * Math.cos(a + .5), 240 + 135 * Math.sin(a + .5), 320 + 620 * Math.cos(a), 240 + 520 * Math.sin(a))
      pen.strokeStyle = `hsla(${hue - 70},100%,60%,${.16 + .6 * s.mid})`
      pen.lineWidth = 2 + 4 * s.mid
      pen.stroke()
    }
    for (let i = 13; i >= 0; i--) {
      const z = ((i - far) % 14 + 14) % 14 / 14
      gate(pen, .05 + z * .95, twist, corners, hue + 90 * z + 30 * (i % 2), (1 - z) ** .6 * (.3 + .6 * s.bands[i % 6]) * Math.min(1, z * 9), 1.5)
    }
    if (beats !== s.beats && since > .42) { gates.push({ z: 1, power: .5 + .5 * s.kick }); since = 0 }
    beats = s.beats
    for (const g of gates) {
      g.z -= dt * 1.5 * (1.15 - g.z * .5)
      if (g.z > .05) gate(pen, g.z, twist, corners, hue + 150, g.power * Math.min(1, g.z * 4), 3.4)
    }
    while (gates.length && gates[0].z <= .05) gates.shift()
    for (; ticks < s.ticks; ticks++) for (let i = 0; i < 9; i++) stars[(ticks * 9 + i) % stars.length].lit = 1
    pen.lineCap = 'round'
    for (const p of stars) {
      p.lit *= Math.exp(-dt / .5)
      p.z -= dt * (.12 + .5 * s.level)
      if (p.z < .06) p.z += .94
      const k = 60 * p.r / p.z, j = 60 * p.r / (p.z + .03 + .05 * s.level), a = p.a + twist
      pen.beginPath()
      pen.moveTo(320 + j * Math.cos(a), 240 + j * Math.sin(a) * .85)
      pen.lineTo(320 + k * Math.cos(a), 240 + k * Math.sin(a) * .85)
      pen.strokeStyle = `rgba(210,250,255,${.18 + .3 * s.high + .8 * p.lit})`
      pen.lineWidth = 1.2 + 1.6 * (1 - p.z) + 2 * p.lit
      pen.stroke()
    }
    pen.globalCompositeOperation = 'source-over'
  }
}

// ---------------------------------------------------------------------------------------------
// The forecast for a country that isn't there: six towns, one for each part of the music.
function weather(): Show {
  const coast = 'M196 92C232 66 268 84 300 74C338 62 356 88 392 92C430 96 440 126 432 152C424 178 452 192 456 222C460 254 432 262 424 288C416 318 428 344 398 358C364 374 344 344 312 352C278 360 262 386 232 372C204 358 214 328 196 306C178 286 146 292 138 262C130 232 160 220 162 192C164 164 144 154 152 128C158 106 176 106 196 92Z'
  const map = layer(W, H, pen => {
    pen.fillStyle = fade(pen, 0, 0, 0, H, [[0, '#0a4bb8'], [.55, '#1177d6'], [1, '#1fb0d8']])
    pen.fillRect(0, 0, W, H)
    pen.strokeStyle = 'rgba(255,255,255,.13)'
    pen.lineWidth = 1.5
    for (let i = -4; i < 14; i++) { pen.beginPath(); pen.moveTo(i * 64, 0); pen.lineTo(i * 64 - 60, H); pen.moveTo(0, i * 52 + 6); pen.lineTo(W, i * 52 - 20); pen.stroke() }
    pen.translate(26, 6)
    for (let i = 14; i >= 0; i--) { pen.save(); pen.translate(i * .5, i); shape(pen, coast, i > 13 ? '#063068' : '#8a5a1c'); pen.restore() }
    shape(pen, coast, fade(pen, 150, 80, 440, 360, [[0, '#9be04a'], [.5, '#4fbf4d'], [1, '#1f9a5c']]))
    pen.save()
    pen.clip(new Path2D(coast))
    pen.fillStyle = 'rgba(255,240,150,.5)'
    for (const [x, y, r] of [[230, 140, 46], [380, 210, 38], [260, 300, 40]]) for (let i = 0; i < 3; i++) { pen.beginPath(); pen.ellipse(x, y, r - i * 11, (r - i * 11) * .6, -.4, 0, 7); pen.fill() }
    pen.restore()
    pen.lineWidth = 3
    pen.strokeStyle = '#eaffd0'
    pen.stroke(new Path2D(coast))
  })
  const cloudShape = 'M-58 26Q-84 26-84 4Q-84-18-60-20Q-54-50-22-48Q0-66 26-48Q56-50 60-22Q86-18 84 4Q84 26 58 26Z'
  const cloud = (base: string, under: string, angry: boolean) => layer(200, 140, pen => {
    pen.translate(100, 74)
    pen.lineJoin = 'round'
    pen.lineWidth = 9
    pen.strokeStyle = '#0b1c4a'
    pen.stroke(new Path2D(cloudShape))
    shape(pen, cloudShape, fade(pen, 0, -54, 0, 28, [[0, base], [1, under]]))
    if (!angry) return
    disc(pen, -24, -4, 7, '#0b1c4a')
    disc(pen, 24, -4, 7, '#0b1c4a')
    pen.lineCap = 'round'
    pen.lineWidth = 7
    pen.beginPath(); pen.moveTo(-42, -24); pen.lineTo(-16, -15); pen.moveTo(42, -24); pen.lineTo(16, -15); pen.moveTo(-14, 16); pen.quadraticCurveTo(0, 6, 14, 16); pen.stroke()
  })
  const storm = cloud('#8f9fd0', '#3c4a8a', true), fair = cloud('#ffffff', '#bcd9f5', false)
  const face = layer(150, 150, pen => {
    pen.translate(75, 75)
    disc(pen, 0, 0, 57, '#0b1c4a')
    disc(pen, 0, 0, 51, fade(pen, 0, -50, 0, 50, [[0, '#fff27a'], [1, '#ffb01f']]))
    shape(pen, 'M-46-16H46V-8Q44 12 24 12Q8 12 4-6H-4Q-8 12-24 12Q-44 12-46-8Z', '#0b1c4a')
    shape(pen, 'M-36-10H-22L-32 4Q-37 0-36-10ZM14-10H28L18 4Q13 0 14-10Z', '#5fd4ff')
    pen.lineWidth = 6
    pen.lineCap = 'round'
    pen.strokeStyle = '#0b1c4a'
    pen.beginPath(); pen.arc(0, 14, 20, .3, Math.PI - .3); pen.stroke()
  })
  const title = layer(600, 80, pen => {
    letters(pen, 'STORMS TONIGHT', 300, 25, 30, 15, '#0b1c4a', 13)
    letters(pen, 'STORMS TONIGHT', 300, 25, 30, 7.5, '#fff', 20.5)
  })
  const digits = Array.from({ length: 10 }, (_, i) => layer(34, 40, pen => letters(pen, String(i), 17, 9, 22, 6, '#fff', 0)))
  const towns = [[212, 142], [336, 118], [430, 176], [226, 236], [372, 284], [272, 338]]
  const drops = Array.from({ length: 90 }, (_, i) => ({ x: i * 67 % 260 - 130, y: i * 41 % 230 }))
  let ticks = 0, bolt = 0, spin = 0, seed = 1
  return (pen, s, _time, dt) => {
    pen.drawImage(map, 0, 0)
    // Pressure lines flex with the mids.
    pen.lineWidth = 3
    for (let k = 0; k < 6; k++) {
      pen.beginPath()
      for (let x = -10; x <= W + 20; x += 26) pen.lineTo(x, 60 + k * 74 + (12 + 34 * s.mid) * Math.sin(x * .011 + k * .8 + s.clock * .9) + 10 * Math.sin(x * .031 - s.clock * 1.3))
      pen.strokeStyle = k % 2 ? 'rgba(255,255,255,.55)' : 'rgba(255,235,120,.7)'
      pen.stroke()
    }
    // The storm is the bass.
    spin += dt * (.5 + 5 * s.bass)
    const eye = 66 + 62 * s.bass + 22 * s.kick
    pen.save()
    pen.translate(326, 226)
    pen.scale(1, .72)
    pen.rotate(spin)
    for (const [color, width] of [['rgba(11,28,74,.55)', 21], ['#fff', 13], ['#ff3d6a', 5]] as const) {
      pen.beginPath()
      for (let arm = 0; arm < 3; arm++) for (let i = 0; i <= 22; i++) {
        const a = arm / 3 * TAU + i * .16, r = eye * (.14 + .86 * i / 22)
        if (i) pen.lineTo(r * Math.cos(a), r * Math.sin(a))
        else pen.moveTo(r * Math.cos(a), r * Math.sin(a))
      }
      pen.lineCap = pen.lineJoin = 'round'
      pen.lineWidth = width
      pen.strokeStyle = color
      pen.stroke()
    }
    pen.restore()
    // Towns, warmer as their part gets louder.
    towns.forEach(([x, y], i) => {
      const degrees = Math.round(99 * s.bands[i])
      disc(pen, x, y, 25, '#0b1c4a')
      disc(pen, x, y, 21, `hsl(${220 - 215 * s.bands[i]},90%,46%)`)
      pen.drawImage(digits[Math.floor(degrees / 10)], x - 25, y - 20)
      pen.drawImage(digits[degrees % 10], x - 9, y - 20)
    })
    // Sun, nodding.
    pen.save()
    pen.translate(92, 108 + 10 * s.kick)
    pen.rotate(s.clock * .5)
    for (let i = 0; i < 12; i++) {
      pen.rotate(TAU / 12)
      const long = 84 + 26 * s.mid + (i % 2 ? 0 : 14 * s.snare)
      shape(pen, `M-11-58L0-${long}L11-58Z`, '#ffd23a')
    }
    pen.restore()
    stamp(pen, face, 92, 108 + 10 * s.kick, 1 + .08 * s.kick, 1 - .08 * s.kick, .12 * wave(s.clock, 2))
    // The storm cloud, its rain and its lightning.
    const x = 506 + 14 * wave(s.clock, 1), y = 104
    pen.beginPath()
    for (const d of drops) {
      d.y += dt * (260 + 300 * s.high)
      if (d.y > 230) d.y -= 230
      pen.moveTo(x + d.x * .6 - d.y * .18, y + 24 + d.y)
      pen.lineTo(x + d.x * .6 - d.y * .18 - 3, y + 24 + d.y + 9 + 12 * s.high)
    }
    pen.lineWidth = 3
    pen.strokeStyle = `rgba(190,235,255,${.25 + .75 * s.high})`
    pen.stroke()
    for (; ticks < s.ticks; ticks++) { if (bolt < .3) seed = ticks; bolt = 1 }
    bolt *= Math.exp(-dt / .14)
    if (bolt > .06) {
      const random = seeded(seed * 77)
      pen.beginPath()
      pen.moveTo(x, y + 14)
      let bx = x, by = y + 14
      while (by < 400) pen.lineTo(bx += (random() - .56) * 74, by += 26 + random() * 26)
      pen.lineJoin = 'round'
      pen.globalAlpha = Math.min(1, bolt * 2)
      for (const [color, width] of [['#0b1c4a', 15], ['#ffe94d', 9], ['#fff', 4]] as const) { pen.strokeStyle = color; pen.lineWidth = width; pen.stroke() }
      pen.globalAlpha = 1
    }
    stamp(pen, fair, 440 + 20 * wave(s.clock, 0), 66, .7)
    stamp(pen, storm, x, y - 6 * s.snare, 1.15 + .16 * s.snare, 1.15 + .1 * s.snare)
    pen.fillStyle = '#e8204f'
    pen.fillRect(0, 414, W, 66)
    pen.fillStyle = '#ffd23a'
    pen.fillRect(0, 408, W, 7)
    stamp(pen, title, 320, 446, 1 + .04 * s.kick)
  }
}

// ---------------------------------------------------------------------------------------------
// The late-night cartoon. The city's windows are the music, the wires carry the treble.
function midnight(): Show {
  const sky = layer(W, H, pen => {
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
  })
  const banks = ([[322, 46, '#6a2ba4', '#ff9ac4'], [356, 36, '#451f86', '#ff6fae']] as const).map(([y, size, base, lit]) => layer(W + 160, H, pen => {
    for (const [color, lift] of [[lit, 0], [base, 7]] as const) {
      const puffs = seeded(y)
      pen.fillStyle = color
      pen.beginPath()
      for (let x = -40; x < W + 220; x += size * .62) {
        const r = size * (.45 + puffs() * .62)
        pen.moveTo(x + r, y + lift)
        pen.arc(x + lift * .5, y + lift + puffs() * 12, r, 0, 7)
      }
      pen.rect(0, y + lift, W + 160, H)
      pen.fill()
    }
  }))
  const skyline = layer(W, H, pen => {
    const random = seeded(33)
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
  })
  // Near towers, each belonging to one part of the music. Low notes on the left.
  const place = seeded(4), towers: { x: number, w: number, h: number, band: number }[] = []
  for (let x = -4; x < W;) { const w = 28 + Math.floor(place() * 4) * 10; towers.push({ x, w, h: 84 + place() * 84, band: Math.min(5, Math.max(0, Math.floor((x + w / 2) / W * 6))) }); x += w + 3 }
  const near = layer(W, H, pen => {
    pen.fillStyle = '#160c42'
    for (const t of towers) { pen.fillRect(t.x, 428 - t.h, t.w, t.h + 60); if (t.w > 44) pen.fillRect(t.x + 12, 408 - t.h, 3, 22) }
  })
  const wires = layer(W, H, pen => {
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
  })
  const roof = layer(W, H, pen => {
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
  })
  const subtitle = layer(W, H, pen => {
    // Subtitle.
    letters(pen, 'IS ANYONE STILL', W / 2 + 84, 402, 18, 11, '#070420', 6.5)
    letters(pen, 'IS ANYONE STILL', W / 2 + 84, 402, 18, 4.6, '#ffe65c', 12.9)
    letters(pen, 'OUT THERE?', W / 2 + 84, 434, 18, 11, '#070420', 6.5)
    letters(pen, 'OUT THERE?', W / 2 + 84, 434, 18, 4.6, '#ffe65c', 12.9)
  })
  const runs = [[620, 52, 10], [592, 52, 34], [532, 52, 54], [608, 86, 114], [592, 140, 196]]
  const sparks: { wire: number, at: number, power: number }[] = []
  let ticks = 0, wind = 0
  return (pen, s, _time, dt) => {
    wind += dt * (1.6 + 5 * s.mid + 3 * s.build)
    pen.drawImage(sky, 0, 0)
    glow(pen, 408, 214, 190 + 130 * s.bass, [[0, `rgba(190,240,255,${.1 + .4 * s.kick})`], [.55, `rgba(170,200,255,${.12 + .42 * s.bass})`], [1, 'rgba(120,120,255,0)']])
    pen.drawImage(banks[0], -80 + 60 * Math.sin(s.clock * .1), -14 * s.bass)
    pen.drawImage(skyline, 0, 0)
    pen.drawImage(banks[1], -80 - 70 * Math.sin(s.clock * .13), 26 - 8 * s.bass)
    pen.drawImage(near, 0, 0)
    for (const t of towers) {
      const rows = Math.floor((t.h - 10) / 11), lit = s.bands[t.band] * rows
      for (let r = 0; r < rows; r++) {
        const on = Math.min(1, Math.max(0, lit - r))
        pen.fillStyle = on > .05 ? `hsla(${185 + 150 * r / rows},100%,${62 + 10 * on}%,${.2 + .8 * on})` : 'rgba(111,242,255,.1)'
        for (let x = t.x + 4; x < t.x + t.w - 6; x += 10) pen.fillRect(x, 414 - r * 11, 7, 7)
      }
    }
    pen.drawImage(wires, 0, 0)
    for (; ticks < s.ticks; ticks++) if (sparks.length < 14) sparks.push({ wire: ticks * 3 % runs.length, at: 0, power: .5 + .5 * s.hat })
    pen.globalCompositeOperation = 'lighter'
    for (const p of sparks) {
      p.at += dt * 1.25
      const [x0, y0, y1] = runs[p.wire], u = 1 - p.at, x = (1 - u) ** 2 * -20 + 2 * u * (1 - u) * (x0 - 20) / 2 + u * u * x0
      const y = (1 - u) ** 2 * y1 + 2 * u * (1 - u) * ((y0 + y1) / 2 + 58) + u * u * y0
      glow(pen, x, y, 26 * p.power, [[0, '#fff'], [.2, 'rgba(130,240,255,.9)'], [1, 'rgba(60,120,255,0)']])
    }
    pen.globalCompositeOperation = 'source-over'
    while (sparks.length && sparks[0].at >= 1) sparks.shift()
    pen.drawImage(roof, 0, 0)
    // Her scarf.
    const tail = (i: number) => (2 + i * 1.5) * (.5 + s.mid + .6 * s.snare) * Math.sin(wind - i * .62)
    pen.beginPath()
    pen.moveTo(154, 324)
    pen.quadraticCurveTo(172, 333, 190, 323)
    for (let i = 1; i < 13; i++) pen.lineTo(190 + i * (7 + 3 * s.mid), 326 + tail(i) - i * 1.6 * s.mid)
    for (let i = 12; i > 0; i--) pen.lineTo(190 + i * (7 + 3 * s.mid), 337 + tail(i) + Math.sin(i * .4) * 3 - i * 1.6 * s.mid)
    pen.quadraticCurveTo(172, 346, 152, 334)
    pen.closePath()
    pen.fillStyle = '#ff3d7f'
    pen.fill()
    pen.lineWidth = 2.5
    pen.strokeStyle = '#ffa1c0'
    pen.beginPath()
    pen.moveTo(154, 325)
    pen.quadraticCurveTo(172, 334, 190, 324)
    for (let i = 1; i < 13; i++) pen.lineTo(190 + i * (7 + 3 * s.mid), 327 + tail(i) - i * 1.6 * s.mid)
    pen.stroke()
    pen.drawImage(subtitle, 0, 0)
  }
}

// ---------------------------------------------------------------------------------------------
// The test card, for quiet passages: its colour bars are the six bands and the overall level.
function testcard(): Show {
  const colors = ['#e8e8e8', '#e6d21c', '#1fd0d6', '#22c23a', '#d42bc4', '#e02a2a', '#2438e0']
  const card = layer(W, H, pen => {
    pen.fillStyle = '#23262c'
    pen.fillRect(0, 0, W, H)
    pen.strokeStyle = 'rgba(235,240,245,.5)'
    pen.lineWidth = 2
    pen.beginPath()
    for (let x = 0; x <= W; x += 40) { pen.moveTo(x, 0); pen.lineTo(x, H) }
    for (let y = 0; y <= H; y += 40) { pen.moveTo(0, y); pen.lineTo(W, y) }
    pen.stroke()
    for (let i = 0; i < 16; i++) { pen.fillStyle = i % 2 ? '#f2f2f2' : '#101114'; pen.fillRect(i * 40, 0, 40, 18); pen.fillRect((15 - i) * 40, H - 18, 40, 18) }
  })
  const label = layer(260, 60, pen => letters(pen, 'ECHO', 130, 18, 25, 7, '#f4f4f0', 20))
  const wait = layer(320, 40, pen => letters(pen, 'STAND BY', 160, 10, 19, 5.4, '#101114', 11))
  return (pen, s) => {
    pen.drawImage(card, 0, 0)
    const r = 204 + 9 * s.kick
    pen.save()
    pen.beginPath()
    pen.arc(320, 240, r, 0, 7)
    pen.clip()
    pen.fillStyle = '#0c0d10'
    pen.fillRect(100, 20, 440, 440)
    colors.forEach((color, i) => {
      const v = i < 6 ? s.bands[i] : s.level, x = 110 + i * 60, tall = 34 + 150 * v
      pen.globalAlpha = .2
      pen.fillStyle = color
      pen.fillRect(x, 96, 60, 184)
      pen.globalAlpha = 1
      pen.fillRect(x, 280 - tall, 60, tall)
    })
    pen.drawImage(label, 190, 40)
    // A trace built from the three parts of the music.
    pen.fillStyle = '#06130d'
    pen.fillRect(100, 284, 440, 86)
    pen.beginPath()
    for (let x = 110; x <= 530; x += 3) {
      const u = x - 320, hold = Math.exp(-((u / 170) ** 2))
      pen.lineTo(x, 327 + hold * (30 * (s.bass * .6 + s.kick * .4) * Math.sin(u * .028 + s.clock * 6) + 17 * s.mid * Math.sin(u * .083 - s.clock * 9) + 11 * s.high * Math.sin(u * .31 + s.clock * 17)))
    }
    pen.lineJoin = 'round'
    pen.strokeStyle = 'rgba(70,255,150,.3)'
    pen.lineWidth = 9
    pen.stroke()
    pen.strokeStyle = '#a5ffc8'
    pen.lineWidth = 3
    pen.stroke()
    pen.fillStyle = '#f2f2ea'
    pen.fillRect(100, 374, 440, 80)
    pen.drawImage(wait, 160, 382)
    pen.restore()
    pen.beginPath()
    pen.arc(320, 240, r, 0, 7)
    pen.lineWidth = 7 + 6 * s.kick
    pen.strokeStyle = '#f2f2ea'
    pen.stroke()
    // Corner dials count the snares and hats.
    ;[[62, 66], [578, 66], [62, 414], [578, 414]].forEach(([x, y], i) => {
      const v = i % 2 ? s.hat : s.snare
      disc(pen, x, y, 38, '#f2f2ea')
      disc(pen, x, y, 32, i % 2 ? '#2438e0' : '#e02a2a')
      pen.save()
      pen.translate(x, y)
      pen.rotate(i * 1.57 + s.clock * .6 + (i % 2 ? s.ticks : s.claps) * .52)
      pen.fillStyle = '#f2f2ea'
      pen.fillRect(-4 - 3 * v, -32, 8 + 6 * v, 32)
      pen.restore()
    })
  }
}

const makers: Record<Programme, () => Show> = { commercial, shapes, tunnel, weather, midnight, testcard }

// The picture on the tube. A programme's layers are painted the first time it is shown.
export function createStudio() {
  const picture = layer(W, H, pen => { pen.fillStyle = '#000'; pen.fillRect(0, 0, W, H) }), pen = picture.getContext('2d')!
  const shows = new Map<Programme, Show>()
  const ready = (name: Programme) => {
    let show = shows.get(name)
    if (!show) shows.set(name, show = makers[name]())
    return show
  }
  return {
    picture,
    prepare: ready,
    draw(name: Programme, s: Signal, time: number, dt: number) {
      pen.save()
      ready(name)(pen, s, time, dt)
      pen.restore()
    },
  }
}

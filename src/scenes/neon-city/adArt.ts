// The billboard ads, one for each of ECHO's landscapes plus the cola, drawn live. Each answers the
// music the way its landscape does. Their text is Japanese, in signs.woff2, which only holds the characters used
// here: run scripts/nocturne-signs.py after changing any. Distances are in hundredths of the picture's height. No three.js.
import type { Ad } from './music.ts'

type Context = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D
type Point = readonly [x: number, y: number]

/** What the ads need to know about this moment. Everything rests at 0. */
export interface AdMoment {
  t: number                                      // seconds
  kick: number, snare: number, mel: number       // 0–1
  channel: number                                // Dead Air's TV: DJ, news, colour bars, and round again
  hot: number, held: number, jump: number        // a drop: its burst, its afterglow, and Starsector's leap
  vesper: boolean                                // which planet Starsector has reached
  road: number, aurora: number, stars: number    // how far each of these has travelled
}

const TAU = Math.PI * 2
const spread = (from: number, to: number, count: number) => Array.from({ length: count }, (_, i) => from + (to - from) * i / (count - 1))
const turn = (x: number, by: number) => ((x % by) + by) % by
/** The same shapes every time: a small seeded random. */
const seeded = (seed: number) => {
  let a = seed * 0x9e3779b1 | 0
  const next = () => { a = a + 0x6d2b79f5 | 0; let v = Math.imul(a ^ a >>> 15, 1 | a); v = v + Math.imul(v ^ v >>> 7, 61 | v) ^ v; return ((v ^ v >>> 14) >>> 0) / 4294967296 }
  return { next, between: (from: number, to: number) => from + (to - from) * next() }
}

// `middle` is how far the middle of a line of text sits above its baseline, for a letter size of 1.
interface Face { readonly style: string, readonly family: string, readonly middle: number }
const SIGN: Face = { style: '900', family: `'Nocturne Signs', 'Hiragino Sans', 'Yu Gothic', 'Noto Sans JP', sans-serif`, middle: .38 }
const SLANTED: Face = { ...SIGN, style: 'italic 900' }
/** Resolves once the signs' font is in, or has failed and a system font stands in. Draw no ad before it. */
export const signsReady = (file: string) => new FontFace('Nocturne Signs', `url(${file})`, { weight: '900' }).load().then(font => { document.fonts.add(font); widths.clear() }).catch(() => console.warn('Nocturne: the billboards use a system font, theirs did not load'))
const widths = new Map<string, number>()

class Pen {
  readonly wide: number; readonly cx: number
  private readonly ctx: Context; private readonly k: number; private glowing = false
  constructor(ctx: Context, width: number, height: number, sky: readonly (readonly [number, string])[]) {
    this.ctx = ctx; this.k = height / 100; this.wide = width / this.k; this.cx = this.wide / 2
    ctx.setTransform(this.k, 0, 0, this.k, 0, 0)
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.lineJoin = 'round'; ctx.lineCap = 'butt'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'
    const fade = ctx.createLinearGradient(0, 0, 0, 100)
    for (const [at, colour] of sky) fade.addColorStop(at, colour)
    ctx.fillStyle = fade; ctx.fillRect(0, 0, this.wide, 100)
  }
  private fill(colour: string) { if (this.glowing) this.ctx.shadowColor = colour; this.ctx.fillStyle = colour; this.ctx.fill() }
  private trace(points: readonly Point[]) { this.ctx.beginPath(); for (const [x, y] of points) this.ctx.lineTo(x, y) }
  poly(points: readonly Point[], colour: string) { this.trace(points); this.ctx.closePath(); this.fill(colour) }
  line(points: readonly Point[], colour: string, width: number) {
    this.trace(points); if (this.glowing) this.ctx.shadowColor = colour
    this.ctx.strokeStyle = colour; this.ctx.lineWidth = Math.max(1 / this.k, width); this.ctx.stroke()
  }
  disc(x: number, y: number, r: number, colour: string, ry = r) { this.ctx.beginPath(); this.ctx.ellipse(x, y, Math.max(0, r), Math.max(0, ry), 0, 0, TAU); this.fill(colour) }
  rect(x0: number, y0: number, x1: number, y1: number, colour: string, r = 0) { this.ctx.beginPath(); this.ctx.roundRect(x0, y0, x1 - x0, y1 - y0, r); this.fill(colour) }
  /** Add the blurred light of some shapes. They are drawn far off the picture, so only their shadows land on it. */
  glow(shapes: () => void, blur: number, amount: number) {
    const { ctx, k } = this, away = 500
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.shadowBlur = 2 * blur * k; ctx.shadowOffsetX = away * k; ctx.translate(-away, 0); this.glowing = true
    for (let left = amount; left > .004; left--) { ctx.globalAlpha = Math.min(1, left); shapes() }
    this.glowing = false; ctx.restore()
  }
  /** One line of text around `x`, made smaller if it is wider than `wide` of the picture. `neon` is the colour it glows in. */
  text(words: string, y: number, size: number, colour: string, { x = this.cx, face = SIGN, track = 0, shadow, neon, wide = .9 }: { x?: number, face?: Face, track?: number, shadow?: string, neon?: string, wide?: number } = {}) {
    const { ctx } = this, letters = [...words], sizes = letters.map(c => {
      const key = face.style + face.family + c; let width = widths.get(key)
      if (width === undefined) { ctx.font = `${face.style} 100px ${face.family}`; widths.set(key, width = ctx.measureText(c).width / 100) }
      return width
    })
    const long = sizes.reduce((sum, w) => sum + w, track * (letters.length - 1)), fit = Math.min(size, this.wide * wide / long)
    ctx.font = `${face.style} ${fit}px ${face.family}`
    const write = (off: number, ink: string) => { let at = x - long * fit / 2 + off; ctx.fillStyle = ink; letters.forEach((c, i) => { ctx.fillText(c, at, y + off + face.middle * fit); at += (sizes[i] + track) * fit }) }
    if (shadow) write(.045 * fit, shadow)
    if (neon) { ctx.shadowColor = neon; ctx.shadowBlur = .55 * fit * this.k; write(0, neon); ctx.shadowBlur = 0; ctx.shadowColor = 'transparent' }
    write(0, colour)
  }
}

type Draw = (ctx: Context, width: number, height: number, m: AdMoment) => void

const starsector: Draw = (ctx, width, height, { jump, vesper, stars }) => {
  const a = new Pen(ctx, width, height, [[0, '#040820'], [1, '#16246e']]), r = seeded(4), { cx } = a, cy = 40, pr = 25 * (1 - .75 * jump)
  for (let i = 0; i < 70; i++) {
    const an = r.between(0, TAU), q0 = 6 + turn(r.next() + stars, 1) ** 1.3 * 95, q1 = q0 + 1.2 + jump * 34, c = Math.cos(an), s = Math.sin(an)
    a.line([[cx + c * q0, 42 + s * q0], [cx + c * q1, 42 + s * q1]], ['#9fe8ff', '#ffffff', '#b7a2ff'][Math.floor(r.next() * 3)], .7 + .8 * jump)
  }
  const cols = vesper ? ['#8a5cff', '#c79bff', '#6a3ee0'] : ['#ffb14a', '#ffd98a', '#e0782a']
  const rings = (from: number, to: number) => { for (const [f, w] of [[2, 1.5], [1.75, 2.6]]) a.line(spread(from, to, 40).map(q => [cx + pr * f * Math.cos(q) * .97, cy + pr * f * (Math.sin(q) * .27 - Math.cos(q) * .24)] as const), cols[1], w * pr / 25) }
  rings(Math.PI, TAU); a.disc(cx, cy, pr, cols[0])
  ;[[-.62, .16], [-.22, .2], [.22, .14], [.55, .16]].forEach(([y0, h], i) => {
    const ys = spread(y0, y0 + h, 5), half = (y: number) => pr * Math.sqrt(1 - y * y)
    a.poly([...ys.map(y => [cx - half(y), cy + pr * y] as const), ...ys.reverse().map(y => [cx + half(y), cy + pr * y] as const)], cols[1 + i % 2])
  })
  rings(0, Math.PI)
  if (jump > .05) a.rect(0, 68, a.wide, 100, '#101a58')
  a.text('スターセクター', 79, 17, '#dcfbff', { neon: '#1cc8ff' }); a.text(`次は ${vesper ? 'ヴェスパー' : 'アウレリア'}`, 93, 8.5, '#ffffff')
}

const redline: Draw = (ctx, width, height, { kick, hot, road }) => {
  const a = new Pen(ctx, width, height, [[0, '#42105e'], [.32, '#e8385c'], [.56, '#ffa23c'], [.57, '#a8661a'], [1, '#c98520']]), { cx } = a, s = 19 * (1 + .13 * kick + .15 * hot), r = seeded(1)
  a.glow(() => a.disc(cx, 44, s * 1.25, '#ff8a3a'), 7, .8); a.disc(cx, 44, s, '#fff0a0'); a.rect(0, 57, a.wide, 100, '#b0701c')
  for (let i = 0; i < 12; i++) { const x = i * a.wide / 10 - 6; a.poly([[x - 9, 57], [x + 4, 57 - r.between(3, 9)], [x + 16, 57]], '#7a2450') }
  a.poly([[cx - 2.5, 57], [cx + 2.5, 57], [cx + 62, 100], [cx - 62, 100]], '#2a1838')
  for (let i = 0; i < 5; i++) {
    const z = turn(i - road, 5) / 5, y = (q: number) => 57 + 43 / (1 + 5 * q), y0 = y(z), y1 = y(Math.min(1, z + .09)), w0 = (y0 - 57) * .035, w1 = (y1 - 57) * .035
    a.poly([[cx - w0, y0], [cx + w0, y0], [cx + w1, y1], [cx - w1, y1]], '#ffd24a')
  }
  const b = 73 + 1.6 * kick, sides = [-1, 1]
  if (hot > .02) for (const q of sides) a.poly([[cx + q * 13, b + 13], [cx + q * 19, b + 13], [cx + q * 60, 101], [cx + q * 42, 101]], '#ff2a3a')
  a.poly([[cx - 14, b], [cx + 14, b], [cx + 18, b + 10], [cx - 18, b + 10]], '#ff4a3a'); a.poly([[cx - 11, b + 1.6], [cx + 11, b + 1.6], [cx + 14, b + 8.4], [cx - 14, b + 8.4]], '#240a1c')
  for (let i = 0; i < 3; i++) a.line([[cx - 12 - i, b + 3.4 + i * 2.2], [cx + 12 + i, b + 3.4 + i * 2.2]], '#7a2030', .6)
  a.rect(cx - 21, b + 9, cx + 21, b + 20, '#e02432', 2); a.rect(cx - 19, b + 11, cx + 19, b + 16, '#2a0812', 1)
  for (const q of sides) a.rect(cx + q * 13.5 - 4.6, b + 11.8, cx + q * 13.5 + 4.6, b + 15.2, kick + hot > .35 ? '#ff8a80' : '#ff3a3a', .6)
  a.rect(cx - 5.5, b + 16.4, cx + 5.5, b + 20, '#fff2c0', .5); a.text('JONEE', b + 18.3, 3.4, '#301020')
  for (const q of sides) for (const x of [10, 14]) a.disc(cx + q * x, b + 20.5, 1.5, kick > .4 ? '#ffd070' : '#908090')
  a.text('レッドライン', 13, 19, '#ffffff', { face: SLANTED, shadow: '#c01848', neon: '#ff2a78' })
}

const bloom: Draw = (ctx, width, height, { t, kick, hot, aurora }) => {
  const a = new Pen(ctx, width, height, [[0, '#1c1a4c'], [.6, '#9a78c8'], [.64, '#e8c0e4'], [.65, '#54407e'], [1, '#2a2050']]), { cx, wide } = a, r = seeded(5)
  const top = (i: number, x: number) => 14 + 11 * i + 7 * Math.sin(x * .045 + aurora + i * 2), across = spread(-12, wide + 12, 28)
  // Each band of the aurora stops where the next begins, so their light doesn't pile up.
  a.glow(() => ['#2affb0', '#ff70d8', '#3fd8ff'].forEach((c, i) => a.poly([...across.map(x => [x, top(i, x)] as const),
    ...[...across].reverse().map(x => [x, i < 2 ? Math.min(top(i, x) + 15, Math.max(top(i, x), top(i + 1, x))) : top(i, x) + 15] as const)], c)), 4, .55 + .5 * kick + .9 * hot)
  for (const [c, h0, off] of [['#7f69ac', 26, 0], ['#c9b4e2', 18, 11]] as const)
    a.poly([[0, 64], ...spread(-5, wide + 5, 15).map(x => [x + off, 64 - h0 * (.25 + .75 * Math.abs((x + off - cx) / (wide / 2)) ** .8) * r.between(.55, 1)] as const), [wide, 64]], c)
  const y = 1.8 * Math.sin(t * 1.5) - 3.5 * hot
  a.rect(cx - 8, 14 + y, cx + 8, 60 + y, '#17142c'); a.rect(cx + 4, 14 + y, cx + 8, 60 + y, '#322a52')
  a.glow(() => a.rect(cx - 2.4, 18 + y, cx + .4, 56 + y, '#ffe8ff'), 2.4, .6 + 1.2 * kick); a.rect(cx - 1.7, 18 + y, cx - .3, 56 + y, '#ffffff')
  a.rect(cx - 7, 67 - y, cx + 7, 78, '#241c44')
  for (let i = 0; i < 3; i++) { const h = 68 + i * 4 + Math.sin(t * 3 + i); a.line([[cx - 16 - 4 * i, h], [cx + 16 + 4 * i, h]], '#a98ad0', .7) }
  a.text('ブルーム', 88, 18, '#fff0fc', { track: .2, neon: '#ff5cd0' })
}

const lavender: Draw = (ctx, width, height, m) => {
  const a = new Pen(ctx, width, height, [[0, '#8f82c4'], [.45, '#cbb6dc'], [.72, '#ffe9d2'], [1, '#ffe3cf']]), { t, kick, mel } = m, hot = Math.max(m.hot, .35 * m.held), x = a.cx + 17, y = 33 - 3 * hot
  a.glow(() => a.disc(x, y, 15 + 2 * kick, '#fff4dc'), 6, .5 + .5 * hot); a.disc(x, y, 12.5 + 1.2 * kick, '#fffaf0')
  // Misty ridges slide sideways and rise with the song.
  ;([[50, 11, '#b7a4d6', .5], [60, 13, '#9580c2', .9], [71, 12, '#6f5aa6', 1.5]] as const).forEach(([foot, tall, c, speed], k) => {
    const lift = 1 + .22 * mel + .3 * hot + (k === 2 ? .12 * kick : 0)
    a.poly([[-4, 101], ...spread(-4, a.wide + 4, 90).map(x => {
      const q = x / 100 + t * .02 * speed + k * 3.7, peak = Math.abs(Math.sin(q * 5.1)) * .55 + Math.abs(Math.sin(q * 11.7 + k)) * .3 + Math.abs(Math.sin(q * 24.3 + 2 * k)) * .12
      return [x, foot + 5 - tall * 1.5 * peak * lift] as const
    }), [a.wide + 4, 101]], c)
  })
  a.rect(0, 77, a.wide, 101, '#5b4792'); a.text('ラベンダーピークス', 88, 15, '#fff2e2', { wide: .94, neon: '#c48cff' })
}

const crimson: Draw = (ctx, width, height, m) => {
  const a = new Pen(ctx, width, height, [[0, '#16031a'], [.6, '#7a0c34'], [1, '#1c0410']]), { cx, wide } = a, { t, kick } = m, hot = Math.max(m.hot, .55 * m.held), s = 21 * (1 + .1 * kick)
  const stars: Point[] = [[cx - 44, 14], [cx - 33, 8], [cx - 25, 17], [cx + 25, 12], [cx + 35, 19], [cx + 45, 9]]
  a.line(stars.slice(0, 3), '#c05a80', .6); a.line(stars.slice(3), '#c05a80', .6); for (const [x, y] of stars) a.disc(x, y, 1.1, '#ffd8e4')
  a.glow(() => a.disc(cx, 42, s * 1.12, '#ff2850'), 6, .7 + .8 * hot); a.disc(cx, 42, s, '#ff4a6c')
  if (hot > .1) for (let i = 0; i < 4; i++) a.line(spread(2, s * .93, 14).map(q => { const an = q * .17 + i * 1.57 + t * .8; return [cx + q * Math.cos(an), 42 + q * Math.sin(an)] as const }), '#ffd0d8', 2.4 * Math.min(1, hot + .3))
  if (hot < .97) a.disc(cx + 34 * hot, 42 - 10 * hot, s * .93 * (1 - hot), '#1c0412') // the eclipse, until a drop pushes it off
  for (const q of [-1, 1]) {
    a.poly([[cx + q * 5, 66], [cx + q * 22, 50], [cx + q * 34, 54], [cx + q * 52, 30], [cx + q * wide, 20], [cx + q * wide, 100], [cx + q * 5, 100]], '#4c0a22')
    a.poly([[cx + q * 8, 72], [cx + q * 34, 60], [cx + q * wide, 44], [cx + q * wide, 100], [cx, 100]], '#2a0514')
  }
  const lava = `rgb(${150 + 105 * kick | 0} ${20 + 90 * kick | 0} ${50 + 80 * kick | 0})`
  for (const dx of [-34, -4, 28]) a.line([[cx, 64], [cx + dx * .3, 72], [cx + dx * .55, 79], [cx + dx, 101]], lava, 1.6)
  a.rect(0, 77, wide, 100, '#1a0310'); a.text('紅の地平線', 88, 16, '#ffd6de', { track: .08, wide: .92, neon: '#ff2048' })
}

const TOWERS = [6.9, 6.2, 12.3, 6.4, 12.4, 17, 6.4, 21.2, 8.3, 7.4, 10, 13, 7.8] // the bay's skyline
const delirium: Draw = (ctx, width, height, { t, kick, mel, hot }) => {
  const a = new Pen(ctx, width, height, [[0, '#0c0636'], [.4, '#5a18a8'], [.62, '#ff62c0'], [.63, '#7a2ab8'], [1, '#2a0c5c']]), { wide } = a, r = seeded(4)
  const over = (x: number): Point => [x, 30 - 15 * Math.sin(Math.PI * (x / wide * .8 + .1))], arc = spread(-12, wide + 12, 48).map(over)
  a.glow(() => a.line(arc, '#5a78ff', 5), 3, .7 + .6 * hot + .3 * kick); a.line(arc, '#d8e4ff', 1.5)
  const [sx, sy] = over(-2 + (wide + 4) * turn(t * .4 + hot * .3, 1)) // a spark runs along the arc
  a.glow(() => a.disc(sx, sy, 5, '#ffffff'), 3, 1); a.disc(sx, sy, 1.8, '#ffffff')
  for (let k = 0; k < TOWERS.length; k++) {
    const x = wide * .08 + k * 3.7, h = TOWERS[k]
    a.rect(x, 63 - h, x + 3, 63, '#2c0f66'); a.rect(x, 64, x + 3, 64 + h * .5, '#a040c8')
    for (let y = 63 - h + 1.4; y < 62; y += 2.4) if (r.next() < .5 + .5 * mel) a.rect(x + .7, y, x + 2.2, y + 1.1, '#ffd8ff')
  }
  const px = wide * .82; a.line([[px + 7, 80], [px + 3, 58], [px, 36]], '#140626', 2.6)
  for (const an of [-165, -140, -100, -55, -25, 5, 180]) {
    const c = Math.cos(an / 360 * TAU), s = Math.sin(an / 360 * TAU), sway = 1.2 * Math.sin(t * 2 + an)
    a.poly([[px, 35], [px + c * 10, 33 + s * 7], [px + c * 21, 41 + s * 6 + sway], [px + c * 11, 37 + s * 6]], '#140626')
  }
  a.rect(0, 76, wide, 100, '#1e0848'); a.text('デリリウム', 84, 14, '#ffd8f4', { track: .06, neon: '#ff3cc0' }); a.text('あなたがここにいてほしい', 95.2, 6.8, '#ffffff')
}

const deadair: Draw = (ctx, width, height, { t, kick, mel, hot, channel }) => {
  const a = new Pen(ctx, width, height, [[0, '#0c1420'], [.72, '#142430'], [.73, '#3a2016'], [1, '#1c0e0c']]), cx = a.cx - 6, on = turn(channel, 3), sides = [-1, 1]
  if (hot > .02) a.glow(() => { for (let i = 0; i < 10; i++) { const q = i * .6283 + t; a.poly([[cx, 38], [cx + 150 * Math.cos(q), 38 + 150 * Math.sin(q)], [cx + 150 * Math.cos(q + .16), 38 + 150 * Math.sin(q + .16)]], i % 2 ? '#36e0ff' : '#ff4ab0') } }, 1.5, .9 * hot)
  for (const q of sides) a.line([[cx, 12], [cx + 10 * q, 2]], '#a0a8b0', 1)
  a.glow(() => a.rect(cx - 27, 12, cx + 27, 58, ['#36e0ff', '#ff4ab0', '#ffd23a'][on], 4), 6, .5 + .4 * kick)
  a.rect(cx - 30, 10, cx + 30, 62, '#7a4a2c', 4); a.rect(cx - 25, 14, cx + 25, 54, '#101426', 5)
  if (on === 0) { // the DJ on stage
    for (const q of sides) for (const x of [-26 * q, -12 * q]) a.poly([[cx + q * 22, 16], [cx + q * 22 + x, 54], [cx + q * 22 + x + 4, 54]], '#3a58ff')
    a.disc(cx, 32, 5, '#36e0ff'); a.rect(cx - 13, 38, cx + 13, 46, '#ff4ab0', 1)
    for (let i = 0; i < 6; i++) a.disc(cx - 20 + i * 8, 53 - 3 * kick * (i % 2), 4, '#0a0c18')
  } else if (on === 1) { // the news
    a.rect(cx - 24, 15, cx + 24, 53, '#6a2ac0', 4); a.disc(cx, 27, 9.4, '#2a1420', 9.8); a.rect(cx - 9.4, 27, cx + 9.4, 38, '#2a1420', 2); a.disc(cx, 28, 6.2, '#ffc89a', 7)
    a.poly([[cx - 6.4, 27], [cx - 3, 20], [cx + 6.4, 21], [cx + 6.4, 25]], '#2a1420'); for (const q of sides) a.disc(cx + q * 2.5, 28.5, .9, '#2a1420')
    a.disc(cx, 32, 1.8, '#d83050', 1 + mel); a.poly([[cx - 12, 46], [cx - 7, 35], [cx + 7, 35], [cx + 12, 46]], '#ffd23a')
    a.rect(cx - 25, 43, cx + 25, 53, '#ffffff', 1); a.text('猫「ノーコメント」', 48.2, 5.4, '#c01840', { x: cx, wide: .44 })
  } else ['#ffffff', '#ffe23a', '#3affe8', '#3aff5a', '#ff4af0', '#ff3a3a', '#3a4aff'].forEach((c, i) => a.rect(cx - 24 + i * 6.9, 16, cx - 24 + (i + 1) * 6.9, 53, c))
  // The cat watches, tail swinging.
  const x = cx + 40, tail = 5 * Math.sin(TAU * t), fur = '#ff9a4a'
  a.line([[x + 5, 73], [x + 12, 74], [x + 15, 66 + tail * .4], [x + 13 + tail * .6, 60]], fur, 2.6); a.disc(x, 66, 8, fur, 11); a.disc(x, 51, 6.6, fur)
  for (const q of sides) a.poly([[x + q * 6.3, 50], [x + q * 5.6, 40.5], [x + q, 46]], fur)
  for (const y of [59, 64, 69]) a.line([[x - 4, y], [x + 4, y]], '#b85a20', 1.4)
  a.text('デッドエア', 83.8, 15.5, '#eaffff', { track: .04, neon: '#22d8f0' }); a.text('放送事故、毎晩生放送', 95.6, 6.8, '#ffe23a')
}

const cola: Draw = (ctx, width, height, { t, kick, snare, hot }) => {
  const a = new Pen(ctx, width, height, [[0, '#cc340c'], [1, '#a81634']]), { cx } = a, apart = 4 * (a.wide / 100 - 1.3), x = cx - 19 - apart, X = cx + 24 + apart
  for (let i = 0; i < 14; i++) { const q = i * TAU / 14 + t * .35; a.poly([[x, 46], [x + 200 * Math.cos(q), 46 + 200 * Math.sin(q)], [x + 200 * Math.cos(q + .224), 46 + 200 * Math.sin(q + .224)]], '#f0841a') }
  // The can rocks inside its ring.
  const an = (-12 + 5 * Math.sin(t * Math.PI) + 8 * kick) / 360 * TAU, c = Math.cos(an), s = Math.sin(an)
  const tilt = ([u, v]: Point): Point => [x + u * c - v * s, 46 + u * s + v * c], on = (q: number): Point => [x + 23 * Math.cos(q), 46 + 6 * Math.sin(q) - 4 * Math.cos(q)]
  const part = (points: Point[], colour: string) => a.poly(points.map(tilt), colour)
  a.line(spread(Math.PI, TAU, 24).map(on), '#7af4ff', 2.4)
  part([[-12, -29], [-9, -33], [9, -33], [12, -29], [12, 29], [9, 33], [-9, 33], [-12, 29]], '#2c22b4'); part([[-9, -33], [9, -33], [12, -29], [-12, -29]], '#d8e0f0'); part([[-12, 18], [12, 12], [12, 29], [9, 33], [-9, 33], [-12, 29]], '#ff2a44')
  ;[...'BIDU'].forEach((letter, i) => { const [lx, ly] = tilt([0, -20 + i * 11.5]); a.text(letter, ly, 12.5, '#ffffff', { x: lx }) })
  a.line(spread(0, Math.PI, 24).map(on), '#7af4ff', 2.4); a.disc(...on(-t * 5 - 4 * hot), 2.6, '#ffffff')
  a.text('ビドゥ', 25, 19, '#ffffff', { x: X, shadow: '#2c22b4', wide: .44 }); a.text('コーラ', 46, 18, '#fff2a0', { x: X, shadow: '#2c22b4', wide: .42 })
  const g = 14 * (1 + .1 * snare)
  a.poly(Array.from({ length: 28 }, (_, i) => { const r = i % 2 ? g : g * .8; return [X + r * Math.cos(i * TAU / 28), 74 + r * Math.sin(i * TAU / 28)] as const }), '#22d8f0'); a.text('120円', 74.3, 8.4, '#1c1270', { x: X })
}

const ART: Record<Ad, Draw> = { cola, bloom, starsector, deadair, crimson, redline, lavender, delirium }

/** Draw one ad over the whole picture. */
export function drawAd(name: Ad, ctx: Context, width: number, height: number, moment: AdMoment) { ART[name](ctx, width, height, moment) }

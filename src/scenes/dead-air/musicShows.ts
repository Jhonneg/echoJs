// Programmes about music itself: a rave and a DJ. Everyone in them
// is invented. Kicks move bodies, mids swing the lights, treble is the small bright things.
import { crowd, lit, standing, type Pose } from './people.ts'
import { disc, fade, glow, H, layer, letters, shape, TAU, W, wave, type Pen, type Show } from './paint.ts'

// People can't move as sharply as a drum, so they follow it a moment later.
const follow = (from: number, to: number, dt: number, time: number) => from + (to - from) * (1 - Math.exp(-dt / time))

function beam(pen: Pen, x: number, y: number, angle: number, long: number, width: number, color: string, power: number) {
  const dx = Math.cos(angle), dy = Math.sin(angle), g = pen.createLinearGradient(x, y, x + dx * long, y + dy * long)
  g.addColorStop(0, `hsla(${color},${.85 * power})`)
  g.addColorStop(.35, `hsla(${color},${.32 * power})`)
  g.addColorStop(1, `hsla(${color},0)`)
  pen.fillStyle = g
  pen.beginPath()
  pen.moveTo(x - dy * 3, y + dx * 3)
  pen.lineTo(x + dx * long - dy * width, y + dy * long + dx * width)
  pen.lineTo(x + dx * long + dy * width, y + dy * long - dx * width)
  pen.lineTo(x + dy * 3, y - dx * 3)
  pen.fill()
}
function laser(pen: Pen, x: number, y: number, angle: number, color: string, power: number) {
  const ex = x + 900 * Math.cos(angle), ey = y + 900 * Math.sin(angle)
  pen.beginPath()
  pen.moveTo(x, y)
  pen.lineTo(ex, ey)
  pen.strokeStyle = `hsla(${color},${.22 * power})`
  pen.lineWidth = 9
  pen.stroke()
  pen.strokeStyle = `hsla(${color},${power})`
  pen.lineWidth = 2.2
  pen.stroke()
}
function paper(count: number) {
  const bits = Array.from({ length: count }, (_, i) => ({ x: i * 97 % W, y: -(i * 53 % 400) - 10, turn: i, fall: 90 + i * 31 % 110, hue: i * 67 % 360 }))
  let out = 0
  return (pen: Pen, drop: number, dt: number) => {
    out = Math.max(out - dt / 5, drop > .25 ? 1 : 0)
    for (const b of bits) {
      if (b.y > H + 10 && out > 0) b.y = -10 - b.turn * 7 % 90
      if (b.y > H + 10 || (out <= 0 && b.y < 0)) continue
      b.y += b.fall * dt
      const spin = b.y * .06 + b.turn
      pen.fillStyle = `hsl(${b.hue},95%,65%)`
      pen.fillRect(b.x + 14 * Math.sin(spin * .5), b.y, 8 * Math.abs(Math.cos(spin)) + 1, 6)
    }
  }
}

// ---------------------------------------------------------------------------------------------
// The rave. A warehouse, a wall of lights that knows three tricks, lasers and a bouncing floor.
const smile = ['..#######..', '.#########.', '###########', '###..#..###', '###..#..###', '###########', '#.#######.#', '##.#####.##', '.##.....##.', '..#######..']
export function rave(): Show {
  const hall = layer(W, H, pen => {
    pen.fillStyle = fade(pen, 0, 0, 0, H, [[0, '#0a0524'], [.6, '#1c0a4a'], [1, '#080318']])
    pen.fillRect(0, 0, W, H)
    pen.strokeStyle = '#2b1766'
    pen.lineWidth = 3
    for (let i = 0; i < 9; i++) { pen.beginPath(); pen.moveTo(i * 80, 0); pen.lineTo(320 + (i * 80 - 320) * .55, 86); pen.stroke() }
    // Lighting truss.
    pen.strokeStyle = '#4a36a0'
    pen.lineWidth = 3.5
    pen.beginPath(); pen.moveTo(0, 22); pen.lineTo(W, 22); pen.moveTo(0, 44); pen.lineTo(W, 44)
    for (let x = -10; x < W; x += 22) { pen.moveTo(x, 44); pen.lineTo(x + 11, 22); pen.lineTo(x + 22, 44) }
    pen.stroke()
    for (const x of [52, 588]) for (let i = 0; i < 4; i++) { pen.fillStyle = '#0c0626'; pen.fillRect(x - 44, 110 + i * 48, 88, 45); disc(pen, x - 20, 132 + i * 48, 15, '#241357'); disc(pen, x + 20, 132 + i * 48, 15, '#241357') }
  })
  const rows = [crowd(3, W + 120, 10, .55, '#2a0f5c', '#ff4fc3'), crowd(11, W + 120, 17, .5, '#150638', '#7a5cff'), crowd(27, W + 120, 29, .42, '#06020f', '#22d8ff')] as const
  const confetti = paper(70), hop = [0, 0, 0]
  let sweep = 0
  return (pen, s, _time, dt) => {
    sweep += dt * (.3 + 1.1 * s.mid + .8 * s.build)
    const hue = [190, 315, 120, 45][Math.floor(s.beats / 32) % 4]
    pen.drawImage(hall, 0, 0)
    // The wall: level bars, then travelling diamonds, then a face that bops.
    const trick = Math.floor(s.beats / 16) % 3
    for (let y = 0; y < 14; y++) for (let x = 0; x < 28; x++) {
      const cx = x - 13.5, cy = y - 6.5
      let on = 0, shade = hue
      if (trick === 0) { const tall = 1 + 13 * s.bands[Math.min(5, Math.floor(Math.abs(cx) / 2.34))]; on = 13 - y < tall ? 1 : 0; shade = hue + (13 - y) * 9 }
      else if (trick === 1) { const d = Math.abs(cx) * .8 + Math.abs(cy); on = Math.max(0, Math.sin(d * .9 - s.clock * 7)) ** 2 * (.35 + .65 * s.level); shade = hue + d * 9 }
      else { const row = smile[Math.floor(cy + 5 - .9 * s.kick)], c = row?.[Math.floor(cx + 5.6)]; on = c === '#' ? .75 + .25 * s.kick : .1; shade = c === '#' ? 52 : hue }
      pen.fillStyle = `hsla(${shade},100%,60%,${.1 + .82 * on})`
      pen.fillRect(121 + x * 14.3, 62 + y * 13.4, 11.5, 10.6)
    }
    for (const x of [52, 588]) for (let i = 0; i < 4; i++) for (const side of [-20, 20]) disc(pen, x + side, 132 + i * 48, 6 + 9 * s.bass, `hsl(${hue + 40},90%,${22 + 30 * s.kick}%)`)
    glow(pen, 320, 250, 330, [[0, `hsla(${hue},100%,60%,${.2 + .3 * s.bass})`], [1, `hsla(${hue},100%,50%,0)`]])
    // The booth.
    pen.fillStyle = '#0a0424'
    pen.fillRect(238, 248, 164, 70)
    const cue: Pose = { ...standing, nod: .02 * s.kick, left: [.7, 1], right: s.strain > .3 || s.drop > .2 ? [2.7, 3] : [.8, 1.1] }
    lit(pen, 320, 330, 168, cue, '#0a0424', `hsl(${hue},100%,70%)`)
    pen.fillStyle = '#12082f'
    pen.fillRect(232, 252, 176, 70)
    pen.fillStyle = `hsl(${hue},100%,65%)`
    for (let i = 0; i < 12; i++) { const v = 5 + 44 * s.bands[i < 6 ? 5 - i : i - 6]; pen.fillRect(242 + i * 13.3, 312 - v, 9, v) }
    pen.globalCompositeOperation = 'lighter'
    const spread = .16 + .2 * s.mid, power = .28 + .5 * s.high + .22 * s.energy
    for (const [x, base, dir] of [[52, .75, 1], [588, Math.PI - .75, -1]] as const) for (let i = -3; i <= 3; i++) laser(pen, x, 96, base + dir * (.42 * Math.sin(sweep) + i * spread), `${hue + 150},100%,62%`, power * (1 - Math.abs(i) * .12))
    for (let i = 0; i < 8; i++) beam(pen, 60 + i * 74, 42, Math.PI / 2 + .55 * Math.sin(sweep * .8 + i * .8), 380, 42, `${hue + i * 14},100%,60%`, .16 + .42 * s.mid)
    pen.globalCompositeOperation = 'source-over'
    rows.forEach((row, i) => {
      hop[i] = follow(hop[i], s.kick, dt, .035 + .02 * i)
      const y = [196, 226, 268][i] - hop[i] * [13, 20, 30][i]
      pen.drawImage(row[Math.floor(s.beats / (i + 1)) % 2], -60 + 9 * wave(s.clock, i), y)
    })
    confetti(pen, s.drop, dt)
  }
}

// ---------------------------------------------------------------------------------------------
// The DJ. Two records, a mixer whose faders are the music, and somebody enjoying themselves.
export function dj(): Show {
  const record = (color: string, mark: string) => layer(260, 260, pen => {
    pen.translate(130, 130)
    disc(pen, 0, 0, 126, '#08070d')
    for (let r = 50; r < 124; r += 5) { pen.beginPath(); pen.arc(0, 0, r, 0, 7); pen.lineWidth = 1.4; pen.strokeStyle = r % 4 ? '#2b2838' : '#191722'; pen.stroke() }
    for (const a of [.4, .4 + Math.PI]) { pen.beginPath(); pen.moveTo(0, 0); pen.arc(0, 0, 122, a, a + .34); pen.fillStyle = 'rgba(210,220,255,.2)'; pen.fill() }
    disc(pen, 0, 0, 44, color)
    shape(pen, 'M0 0L-16-42A45 45 0 0 1 16-42Z', mark)
    letters(pen, 'ECHO', 0, 12, 13, 4, mark, 7)
    disc(pen, 0, 0, 4, '#eee')
  })
  const records = [record('#ff2f6d', '#fff3cf'), record('#1fd6e8', '#141052')]
  const desk = layer(W, 190, pen => {
    shape(pen, 'M46 26H594L640 128H0Z', fade(pen, 0, 26, 0, 128, [[0, '#3a3450'], [1, '#211c33']]))
    pen.fillStyle = '#0d0a18'
    pen.fillRect(0, 126, W, 64)
    pen.fillStyle = '#ff2f6d'
    pen.fillRect(0, 126, W, 4)
    shape(pen, 'M252 34H388L400 120H240Z', '#14101f')
  })
  const sign = 'ON THE DECKS    REQUESTS IGNORED    TURN IT UP    '
  const ticker = layer(1240, 46, pen => letters(pen, sign, 6, 13, 18, 5, '#ffd84a', 11, false))
  const turn = [0, 0]
  let hop = 0, raise = 0, scratch = 0, claps = 0, slide = 0
  return (pen, s, _time, dt) => {
    hop = follow(hop, s.kick, dt, .04)
    raise = follow(raise, s.strain > .3 || s.drop > .2 || (s.energy > .6 && s.beats % 16 > 11) ? 1 : 0, dt, .16)
    for (; claps < s.claps; claps++) if (claps % 4 === 3) scratch = 1
    scratch = Math.max(0, scratch - dt / .34)
    const pull = Math.sin(scratch * TAU * 1.5) * scratch
    turn[0] += dt * (3.4 + 17 * pull)
    turn[1] += dt * 3.4
    const hue = 265 + 60 * Math.sin(s.clock * .17)
    pen.fillStyle = fade(pen, 0, 0, 0, 340, [[0, `hsl(${hue},75%,14%)`], [1, `hsl(${hue + 50},85%,38%)`]])
    pen.fillRect(0, 0, W, H)
    // A ring of level bars behind the head.
    glow(pen, 320, 165, 250 + 70 * s.bass, [[0, `hsla(${hue + 90},100%,68%,.9)`], [.4, `hsla(${hue + 60},100%,55%,.45)`], [1, `hsla(${hue},100%,40%,0)`]])
    pen.lineCap = 'round'
    for (let i = 0; i < 60; i++) {
      const a = i / 60 * TAU - Math.PI / 2 + s.clock * .12, band = Math.abs((i + 30) % 60 - 30) / 5.01, r = 128 + 10 * hop, long = 8 + 92 * s.bands[Math.min(5, Math.floor(band))] * (.75 + .25 * Math.sin(i * 2.7 + s.clock * 5))
      pen.beginPath()
      pen.moveTo(320 + r * Math.cos(a), 165 + r * Math.sin(a))
      pen.lineTo(320 + (r + long) * Math.cos(a), 165 + (r + long) * Math.sin(a))
      pen.lineWidth = 8
      pen.strokeStyle = `hsl(${hue + 60 + band * 26},100%,66%)`
      pen.stroke()
    }
    disc(pen, 320, 165, 118 + 10 * hop, `hsl(${hue - 10},80%,16%)`)
    // Somebody in a hoodie.
    const y = 9 * hop, x = 320 + 7 * wave(s.clock, 1), ink = '#120a24'
    const arm = (side: number, hx: number, hy: number, ex: number, ey: number) => {
      for (const [color, width] of [[ink, 50], ['#ff5a2e', 40]] as const) {
        pen.lineCap = pen.lineJoin = 'round'
        pen.beginPath(); pen.moveTo(x + side * 62, 236 + y); pen.quadraticCurveTo(ex, ey, hx, hy)
        pen.lineWidth = width
        pen.strokeStyle = color
        pen.stroke()
      }
      disc(pen, hx, hy, 21, ink)
      disc(pen, hx, hy, 16, '#e9a77c')
    }
    const body = `M${x - 88} 344L${x - 82} ${240 + y}Q${x - 74} ${200 + y} ${x - 28} ${194 + y}H${x + 28}Q${x + 74} ${200 + y} ${x + 82} ${240 + y}L${x + 88} 344Z`
    pen.lineJoin = 'round'
    pen.lineWidth = 10
    pen.strokeStyle = ink
    pen.stroke(new Path2D(body))
    shape(pen, body, '#ff5a2e')
    shape(pen, `M${x - 34} ${196 + y}Q${x} ${236 + y} ${x + 34} ${196 + y}L${x + 22} ${182 + y}H${x - 22}Z`, '#c23a1a')
    letters(pen, 'BIDU', x, 262 + y, 24, 8, '#fff3cf', 14)
    pen.save()
    pen.translate(x, 150 + y * 1.6)
    pen.rotate(.07 * wave(s.clock, 2) + .1 * hop * (s.beats % 2 ? 1 : -1))
    pen.beginPath(); pen.ellipse(0, 0, 47, 55, 0, 0, 7); pen.fillStyle = ink; pen.fill()
    pen.beginPath(); pen.ellipse(0, 0, 42, 50, 0, 0, 7); pen.fillStyle = '#e9a77c'; pen.fill()
    shape(pen, 'M-46-6Q-50-62 0-62Q50-62 46-6Q24-22 0-22Q-24-22-46-6Z', '#1fd6e8')
    shape(pen, 'M-50-10Q0-34 50-10Q54 4 40 2Q0-14-40 2Q-54 4-50-10Z', '#0f9fc0')
    shape(pen, 'M-36 0H36V11Q34 22 20 22Q6 22 3 11H-3Q-6 22-20 22Q-34 22-36 11Z', ink)
    pen.fillStyle = `hsl(${hue + 120},100%,75%)`
    for (let i = 0; i < 3; i++) { pen.fillRect(-31 + i * 8, 5, 5, 3 + 10 * s.bands[i]); pen.fillRect(10 + i * 8, 5, 5, 3 + 10 * s.bands[i + 3]) }
    pen.lineWidth = 4.5
    pen.strokeStyle = ink
    pen.beginPath(); pen.arc(0, 25, 12, .3, 2.84); pen.stroke()
    pen.lineWidth = 9
    pen.beginPath(); pen.arc(0, -8, 54, Math.PI * 1.08, Math.PI * 1.92); pen.stroke()
    for (const side of [-1, 1]) { pen.beginPath(); pen.roundRect(side * 50 - 12, -14, 24, 40, 10); pen.fillStyle = ink; pen.fill(); pen.beginPath(); pen.roundRect(side * 50 - 7, -9, 14, 30, 7); pen.fillStyle = '#ffd84a'; pen.fill() }
    pen.restore()
    pen.drawImage(desk, 0, 290)
    ;[158, 482].forEach((dx, i) => {
      const dy = 366, squash = .37
      pen.beginPath(); pen.ellipse(dx, dy + 7, 124, 47, 0, 0, 7); pen.fillStyle = '#0b0813'; pen.fill()
      pen.save()
      pen.translate(dx, dy - 2 * hop)
      pen.scale(.9, .9 * squash)
      pen.rotate(turn[i])
      pen.drawImage(records[i], -130, -130)
      pen.restore()
      // Tone arm.
      const px = dx + (i ? 96 : 104), tip = dx + 46
      pen.lineCap = 'round'
      for (const [color, width] of [['#0b0813', 10], ['#d9dbe8', 5]] as const) { pen.beginPath(); pen.moveTo(px, dy - 34); pen.lineTo(px - 4, dy + 6); pen.lineTo(tip, dy + 14); pen.lineWidth = width; pen.strokeStyle = color; pen.stroke() }
      disc(pen, px, dy - 34, 9, '#d9dbe8')
    })
    s.bands.forEach((v, i) => {
      const fx = 262 + i * 23.4
      pen.fillStyle = '#050309'
      pen.fillRect(fx - 2.5, 336, 5, 60)
      for (let k = 0; k < 7; k++) { pen.fillStyle = k < v * 7.5 ? k > 5 ? '#ff3d5e' : k > 3 ? '#ffd84a' : '#3dffa0' : '#2a2438'; pen.fillRect(fx + 5, 390 - k * 8, 7, 5.5) }
      pen.fillStyle = '#f4f4f0'
      pen.fillRect(fx - 7, 388 - 48 * v, 14, 8)
    })
    // One hand works the record, the other is for the crowd.
    arm(-1, 172 + 26 * pull, 352 - 4 * hop, 178, 296)
    arm(1, 452 + (506 - 452) * raise, 350 + (74 - 350) * raise - 22 * hop * raise, 462 + 40 * raise, 296 - 60 * raise)
    slide += dt * (50 + 60 * s.level)
    pen.drawImage(ticker, -(slide % 990), 424)
    pen.drawImage(ticker, 990 - slide % 990, 424)
  }
}

// Deep sea, the arcade and the news: more places the television can go.
import { letterPath } from './lettering.ts'
import { disc, fade, glow, H, layer, letters, shape, seeded, TAU, W, wave, type Pen, type Show } from './paint.ts'

// ---------------------------------------------------------------------------------------------
// Deep sea. Jellyfish swim on the bass, plankton lights up with the treble, and in the loud
// parts something very large goes by behind them.
export function deepSea(): Show {
  const water = layer(W, H, pen => {
    pen.fillStyle = fade(pen, 0, 0, 0, H, [[0, '#0f86b8'], [.3, '#0a4f94'], [.7, '#081f5c'], [1, '#050a2e']])
    pen.fillRect(0, 0, W, H)
  })
  const reef = layer(W, H, pen => {
    const random = seeded(12)
    for (const [y, color] of [[438, '#0a1c55'], [456, '#050d33']] as const) {
      pen.fillStyle = color
      pen.beginPath(); pen.moveTo(0, H)
      for (let x = 0; x <= W + 40; x += 40) pen.quadraticCurveTo(x - 20, y - 24 * random(), x, y + 10 * random())
      pen.lineTo(W, H); pen.fill()
    }
    for (let i = 0; i < 9; i++) {
      // Fans of coral.
      const x = random() * W, y = 462
      pen.strokeStyle = i % 2 ? '#7a1f7a' : '#b03468'
      pen.lineCap = 'round'
      for (let k = -4; k <= 4; k++) { pen.lineWidth = 5; pen.beginPath(); pen.moveTo(x, y); pen.quadraticCurveTo(x + k * 4, y - 18, x + k * 9, y - 34 - 8 * random()); pen.stroke() }
    }
  })
  const whale = layer(520, 220, pen => {
    shape(pen, 'M14 116C40 62 130 44 226 52C318 58 392 86 440 100C458 84 470 62 500 48C508 62 500 84 488 98C502 108 512 124 508 140C484 136 462 126 446 116C396 142 322 162 246 160C228 178 200 196 172 198C178 184 184 170 184 158C110 160 34 152 14 116Z', fade(pen, 0, 50, 0, 200, [[0, '#0f4a8c'], [1, '#0a2c66']]))
    pen.strokeStyle = 'rgba(120,200,240,.3)'
    pen.lineWidth = 2.5
    for (let i = 0; i < 6; i++) { pen.beginPath(); pen.moveTo(24 + i * 4, 126 + i * 5); pen.quadraticCurveTo(110, 142 + i * 4, 184 - i * 5, 138 + i * 4); pen.stroke() }
    disc(pen, 84, 108, 4, '#bfeeff')
  })
  const jellies = [[190, 210, 74, 315], [430, 150, 56, 190], [330, 330, 42, 265], [560, 300, 36, 330], [70, 340, 33, 175]].map(([x, y, r, hue], i) => ({ x, y, r, hue, swim: i * 1.9 }))
  const plankton = Array.from({ length: 80 }, (_, i) => ({ x: i * 173 % W, y: i * 97 % 460, lit: 0, phase: i }))
  let ticks = 0, squeeze = 0, passing = -300, drift = 0
  const jelly = (pen: Pen, x: number, y: number, r: number, hue: number, pulse: number, t: number, power: number) => {
    const wide = r * (1.06 - .24 * pulse), tall = r * (.8 + .22 * pulse), color = (l: number, a: number) => `hsla(${hue},100%,${l}%,${a})`
    glow(pen, x, y, r * 2.5, [[0, color(65, .22 + .4 * power)], [1, color(50, 0)]])
    pen.lineCap = 'round'
    for (let i = 0; i < 9; i++) {
      const u = (i - 4) / 4, long = r * (2.2 + .7 * Math.sin(i * 2.3)) * (1 + .16 * pulse), inner = i % 3 === 1
      pen.beginPath()
      pen.moveTo(x + u * wide * .8, y)
      for (let k = 1; k <= 9; k++) { const v = k / 9; pen.lineTo(x + u * wide * (.8 - .3 * v * pulse) + r * .17 * v * Math.sin(t * 2.2 - v * 5 + i * .8), y + long * v) }
      pen.strokeStyle = color(inner ? 84 : 72, inner ? .75 : .42)
      pen.lineWidth = inner ? r * .1 : r * .04
      pen.stroke()
    }
    const bell = new Path2D(`M${x - wide} ${y}C${x - wide} ${y - tall * 1.35} ${x + wide} ${y - tall * 1.35} ${x + wide} ${y}Q${x + wide * .75} ${y + r * .2} ${x + wide * .5} ${y}T${x} ${y}T${x - wide * .5} ${y}T${x - wide} ${y}Z`)
    pen.fillStyle = fade(pen, 0, y - tall, 0, y + r * .15, [[0, color(88, .92)], [.45, color(64, .62)], [1, color(56, .82)]])
    pen.fill(bell)
    pen.strokeStyle = color(90, .85)
    pen.lineWidth = r * .045
    pen.stroke(bell)
    for (let i = -2; i <= 2; i++) { pen.beginPath(); pen.moveTo(x + i * wide * .1, y - tall * .86); pen.quadraticCurveTo(x + i * wide * .4, y - tall * .6, x + i * wide * .42, y - r * .08); pen.strokeStyle = color(94, .3 + .5 * power); pen.lineWidth = r * .05; pen.stroke() }
    disc(pen, x, y - tall * .42, r * (.17 + .1 * power), color(96, .45 + .5 * power))
  }
  return (pen, s, _time, dt) => {
    squeeze += (s.kick * .6 + s.bass * .5 - squeeze) * (1 - Math.exp(-dt / .09))
    drift += dt * (.5 + .8 * s.mid)
    pen.drawImage(water, 0, 0)
    // Shafts of light lean with the mids.
    pen.globalCompositeOperation = 'lighter'
    for (let i = 0; i < 6; i++) {
      const x = 40 + i * 118 + 40 * Math.sin(drift * .3 + i), lean = 60 + 40 * Math.sin(drift * .4 + i * 1.3)
      pen.fillStyle = fade(pen, 0, 0, 0, 380, [[0, `rgba(120,230,255,${.1 + .26 * s.mid})`], [1, 'rgba(60,140,255,0)']])
      pen.beginPath(); pen.moveTo(x, -5); pen.lineTo(x + 46, -5); pen.lineTo(x + 100 + lean, 390); pen.lineTo(x - 30 + lean, 390); pen.fill()
    }
    pen.globalCompositeOperation = 'source-over'
    if (s.energy > .55 || passing > -300) { passing += dt * (46 + 50 * s.level); if (passing > W + 300) passing = -300 }
    if (passing > -300) {
      pen.save()
      pen.translate(W - passing, 190 + 16 * Math.sin(drift * .6))
      pen.rotate(.05 * Math.sin(drift * .6 + 1))
      pen.scale(1.15, 1.15 + .02 * Math.sin(drift * 2))
      pen.drawImage(whale, -260, -110)
      pen.restore()
    }
    // Weed sways.
    pen.lineCap = 'round'
    for (let i = 0; i < 12; i++) {
      const x = i * 57 + (i % 3) * 11, tall = 80 + i * 47 % 110
      pen.beginPath(); pen.moveTo(x, H)
      for (let k = 1; k <= 8; k++) pen.lineTo(x + k * (1.5 + 4 * s.mid) * Math.sin(drift * 1.5 - k * .5 + i), H - tall * k / 8)
      pen.lineWidth = 9
      pen.strokeStyle = i % 2 ? '#0d5a5e' : '#0a3d5c'
      pen.stroke()
    }
    pen.drawImage(reef, 0, 0)
    jellies.forEach((j, i) => {
      j.swim += dt * (.5 + 1.1 * s.bass)
      const pulse = Math.min(1, squeeze * (1 - i * .08) + .18 + .18 * Math.sin(j.swim * 2))
      jelly(pen, j.x + 26 * Math.sin(j.swim * .5 + i), j.y + 24 * Math.sin(j.swim * .7 + i * 2) - 20 * squeeze, j.r * (1 + .1 * s.drop), j.hue + 20 * wave(s.clock, i), pulse, s.clock * 1.3 + i, Math.min(1, s.bass * .8 + s.kick * .3))
    })
    for (; ticks < s.ticks; ticks++) for (let i = 0; i < 9; i++) plankton[(ticks * 9 + i * 5) % plankton.length].lit = 1
    pen.globalCompositeOperation = 'lighter'
    for (const p of plankton) {
      p.lit *= Math.exp(-dt / .5)
      const x = (p.x + 20 * Math.sin(drift * .4 + p.phase)) % W, y = (p.y - drift * 14 % 460 + 460) % 460, r = 2 + 8 * p.lit + 3 * s.high
      glow(pen, x, y, r * 1.6, [[0, `rgba(190,255,235,${.35 + .65 * p.lit})`], [.35, `rgba(90,240,220,${.18 + .5 * p.lit})`], [1, 'rgba(40,160,255,0)']])
    }
    pen.globalCompositeOperation = 'source-over'
  }
}

// ---------------------------------------------------------------------------------------------
// The arcade, at 160 × 120. The ship fires on kicks, snares blow things up, a drop brings a boss.
const sprites = {
  ship: ['....#....', '....#....', '...###...', '...#o#...', '.#.###.#.', '.#######.', '####.####', '#..#.#..#'],
  // Our own invaders: a cat, a small television and an eye with wings.
  cat: ['#.......#', '##.....##', '#########', '#.oo.oo.#', '#.oo.oo.#', '####o####', '.#######.', '.#.#.#.#.'],
  set: ['.#.....#.', '..#...#..', '...#.#...', '#########', '#oooooo##', '#oooooo.#', '#oooooo##', '#########', '.#.....#.'],
  eye: ['...#####...', '#.#######.#', '####ooo####', '###o#.#o###', '.##o...o##.', '..##ooo##..', '...#####...'],
  boss: ['...##..........##...', '.....##......##.....', '.......##..##.......', '####################', '#oooooooooooooooo###', '#oo##oooooo##oooo#.#', '#ooo##oooo##ooooo###', '#oooooooooooooooo#.#', '#ooo#o##o##o#oooo###', '#oooo#oo#oo#ooooo#.#', '#oooooooooooooooo###', '####################', '..###..........###..'],
} as const
const numerals = ['####.##.##.####', '.#.##..#..#.###', '###..#####..###', '###..#.##..####', '#.##.####..#..#', '####..###..####', '####..####.####', '###..#.#..#..#.', '####.#####.####', '####.####..####']
export function arcade(): Show {
  const w = 160, h = 120
  const paint = (rows: readonly string[], color: string, eye: string) => layer(rows[0].length, rows.length, pen => rows.forEach((row, y) => [...row].forEach((c, x) => { if (c !== '.') { pen.fillStyle = c === 'o' ? eye : color; pen.fillRect(x, y, 1, 1) } })))
  const ship = paint(sprites.ship, '#7dffea', '#ff4f8b'), boss = paint(sprites.boss, '#ff3d6a', '#fff36b')
  const kinds = [paint(sprites.eye, '#ff6ad5', '#fff'), paint(sprites.cat, '#ffd23a', '#40200a'), paint(sprites.set, '#5dff7a', '#134d8c')]
  const screen = layer(w, h, () => {}), dot = screen.getContext('2d')!
  const foes = Array.from({ length: 24 }, (_, i) => ({ x: 14 + i % 8 * 17, y: 20 + Math.floor(i / 8) * 13, kind: Math.floor(i / 8), away: 0 }))
  const shots: { x: number, y: number }[] = [], bits: { x: number, y: number, dx: number, dy: number, life: number, color: string }[] = []
  const stars = Array.from({ length: 46 }, (_, i) => ({ x: i * 67 % w, y: i * 43 % h, v: 6 + i * 13 % 26 }))
  const random = seeded(77)
  let beats = 0, claps = 0, score = 0, x = 80, giant = 0, hurt = 0, march = 0
  const burst = (bx: number, by: number, color: string, count: number) => { for (let i = 0; i < count && bits.length < 160; i++) { const a = random() * TAU, v = 12 + random() * 46; bits.push({ x: bx, y: by, dx: v * Math.cos(a), dy: v * Math.sin(a), life: .4 + random() * .5, color }) } }
  const number = (value: number, nx: number, ny: number, color: string) => {
    dot.fillStyle = color
    ;[...String(value).padStart(6, '0')].forEach((c, i) => { const cells = numerals[+c]; for (let k = 0; k < 15; k++) if (cells[k] === '#') dot.fillRect(nx + i * 4 + k % 3, ny + Math.floor(k / 3), 1, 1) })
  }
  return (pen, s, _time, dt) => {
    dot.fillStyle = '#07041c'
    dot.fillRect(0, 0, w, h)
    for (const p of stars) { p.y = (p.y + p.v * dt * (.6 + 2.4 * s.level)) % h; dot.fillStyle = p.v > 22 ? `rgba(255,255,255,${.6 + .4 * s.high})` : '#5a4fb0'; dot.fillRect(Math.floor(p.x), Math.floor(p.y), 1, p.v > 26 && s.level > .4 ? 2 : 1) }
    // A grid floor scrolls under the fight.
    dot.fillStyle = `hsl(${285 + 30 * Math.sin(s.clock * .3)},90%,${26 + 22 * s.bass}%)`
    for (let i = 0; i < 6; i++) { const k = (i + s.clock * 1.5 % 1) / 6; dot.fillRect(0, Math.floor(92 + 28 * k * k), w, 1) }
    for (let i = -12; i <= 12; i++) for (let k = 0; k < 28; k++) dot.fillRect(Math.floor(80 + i * (5 + k * .55)), 92 + k, 1, 1)
    march += dt * (.6 + 2 * s.mid)
    const shift = Math.round(9 * Math.sin(march)), step = Math.floor(march * 3) % 2
    if (s.drop > .3 && !giant) giant = 1
    if (giant) giant = s.drop < .05 && s.energy < .3 ? 0 : Math.max(.01, giant)
    x += (80 + 56 * Math.sin(s.clock * 1.1) - x) * (1 - Math.exp(-dt / .12))
    for (; beats < s.beats; beats++) if (shots.length < 12) { shots.push({ x: x - 3, y: 98 }, { x: x + 3, y: 98 }); score += 10 }
    const bx = 80 + 34 * Math.sin(s.clock * .8), by = 34 + 4 * Math.sin(s.clock * 2)
    for (; claps < s.claps; claps++) {
      if (giant) { hurt = 1; burst(bx - 10 + 20 * random(), by - 4 + 10 * random(), '#ffb02e', 14); score += 500; continue }
      const alive = foes.filter(f => !f.away), f = alive[Math.floor(random() * alive.length)]
      if (f) { f.away = 1; burst(f.x + shift, f.y, ['#ff6ad5', '#ffd23a', '#5dff7a'][f.kind], 16); score += 100 }
    }
    hurt = Math.max(0, hurt - dt / .16)
    if (giant) dot.drawImage(boss, 0, 0, 20, 13, Math.floor(bx - 30 + (hurt ? 2 : 0)), Math.floor(by - 18), 60, 39)
    else for (const f of foes) {
      if (f.away) { f.away -= dt / 3; if (f.away < 0) f.away = 0; continue }
      dot.drawImage(kinds[f.kind], Math.round(f.x + shift - 5), Math.round(f.y - 4 + (step ? 1 : 0)))
    }
    for (const b of shots) { b.y -= 150 * dt; dot.fillStyle = '#fff'; dot.fillRect(Math.floor(b.x), Math.floor(b.y), 1, 4) }
    while (shots.length && shots[0].y < 8) shots.shift()
    for (const b of bits) { b.x += b.dx * dt; b.y += b.dy * dt; b.life -= dt; dot.fillStyle = b.color; if (b.life > 0) dot.fillRect(Math.floor(b.x), Math.floor(b.y), b.life > .35 ? 2 : 1, b.life > .35 ? 2 : 1) }
    while (bits.length && bits[0].life <= 0) bits.shift()
    dot.fillStyle = s.kick > .3 ? '#fff36b' : '#ff7a2e'
    dot.fillRect(Math.floor(x) - 1, 109, 2, 2 + Math.floor(5 * s.bass))
    dot.drawImage(ship, Math.floor(x) - 4, 101)
    number(score, 6, 10, '#ffffff')
    // Lives are the six bands.
    s.bands.forEach((v, i) => { for (let k = 0; k < 6; k++) { dot.fillStyle = k < v * 6.4 ? `hsl(${150 - k * 26},100%,60%)` : '#1d1642'; dot.fillRect(118 + i * 6, 15 - k, 4, 1) } })
    pen.imageSmoothingEnabled = false
    pen.drawImage(screen, 0, 0, W, H)
    pen.imageSmoothingEnabled = true
  }
}

// ---------------------------------------------------------------------------------------------
// Space rocks, on an old vector tube: nothing but bright lines. Kicks fire, rocks split, mids
// burn the engine, and the saucer comes out when it gets loud.
export function rocks(): Show {
  const random = seeded(1979)
  interface Rock { x: number, y: number, dx: number, dy: number, r: number, turn: number, spin: number, edge: number[] }
  const rock = (x: number, y: number, r: number): Rock => {
    const a = random() * TAU, v = (16 + 34 * random()) * (1 + 18 / r)
    return { x, y, dx: v * Math.cos(a), dy: v * Math.sin(a), r, turn: random() * TAU, spin: (random() - .5) * 1.6, edge: Array.from({ length: 11 }, () => .72 + .36 * random()) }
  }
  let field = [[90, 90, 58], [540, 110, 52], [120, 380, 46], [520, 370, 60], [330, 60, 34]].map(([x, y, r]) => rock(x, y, r))
  const shots: { x: number, y: number, dx: number, dy: number, life: number }[] = [], bits: { x: number, y: number, dx: number, dy: number, turn: number, long: number, life: number }[] = []
  const stars = Array.from({ length: 60 }, (_, i) => ({ x: i * 151 % W, y: i * 89 % H }))
  const ship = { x: 320, y: 240, dx: 0, dy: 0, turn: -Math.PI / 2 }
  let beats = 0, ticks = 0, score = 0, saucer = -60, broken = false
  const wrap = (v: number, size: number) => (v + size + 80) % (size + 80)   // off one side, on at the other
  // Vector lines glow: a wide faint stroke under a thin bright one.
  const line = (pen: Pen, color: string, power: number, width = 2.6) => {
    pen.lineCap = pen.lineJoin = 'round'
    pen.strokeStyle = `hsla(${color},100%,60%,${.28 * power})`; pen.lineWidth = width * 4.2; pen.stroke()
    pen.strokeStyle = `hsla(${color},100%,${78 + 14 * power}%,${.55 + .45 * power})`; pen.lineWidth = width; pen.stroke()
  }
  const shatter = (x: number, y: number, r: number, count: number) => { for (let i = 0; i < count && bits.length < 120; i++) { const a = random() * TAU, v = 30 + 110 * random(); bits.push({ x: x + r * .5 * Math.cos(a), y: y + r * .5 * Math.sin(a), dx: v * Math.cos(a), dy: v * Math.sin(a), turn: random() * TAU, long: 4 + r * .25 * random(), life: .5 + .6 * random() }) } }
  const split = (i: number) => {
    const old = field[i]
    shatter(old.x, old.y, old.r, 9)
    score += old.r > 40 ? 20 : old.r > 22 ? 50 : 100
    field.splice(i, 1)
    if (old.r > 20 && field.length < 15) field.push(rock(old.x, old.y, old.r * .58), rock(old.x, old.y, old.r * .58))
  }
  return (pen, s, _time, dt) => {
    pen.fillStyle = '#02040c'
    pen.fillRect(0, 0, W, H)
    const hue = `${190 + 30 * Math.sin(s.clock * .2) - 160 * s.drop}`
    pen.fillStyle = `rgba(170,215,255,${.35 + .5 * s.high})`
    for (const p of stars) pen.fillRect(p.x, p.y, 1.8, 1.8)
    // Aim ahead of the rock that is closest.
    let target = field[0], best = Infinity
    for (const f of field) { const d = Math.hypot(f.x - ship.x, f.y - ship.y) - f.r; if (d < best) { best = d; target = f } }
    if (target) {
      const lead = Math.hypot(target.x - ship.x, target.y - ship.y) / 430, want = Math.atan2(target.y + target.dy * lead - ship.y, target.x + target.dx * lead - ship.x)
      ship.turn += Math.atan2(Math.sin(want - ship.turn), Math.cos(want - ship.turn)) * (1 - Math.exp(-dt / .09))
      // Back away from what is near, drift to the middle otherwise.
      const near = Math.max(0, 1 - best / 110)
      ship.dx += dt * ((320 - ship.x) * .5 - 420 * near * Math.cos(want) + 60 * s.mid * Math.cos(s.clock))
      ship.dy += dt * ((240 - ship.y) * .5 - 420 * near * Math.sin(want) + 60 * s.mid * Math.sin(s.clock * 1.3))
    }
    const drag = Math.exp(-dt / .8)
    ship.dx *= drag; ship.dy *= drag
    ship.x = Math.min(600, Math.max(40, ship.x + ship.dx * dt)); ship.y = Math.min(440, Math.max(40, ship.y + ship.dy * dt))
    for (; beats < s.beats; beats++) if (shots.length < 14) shots.push({ x: ship.x + 19 * Math.cos(ship.turn), y: ship.y + 19 * Math.sin(ship.turn), dx: 430 * Math.cos(ship.turn), dy: 430 * Math.sin(ship.turn), life: 1.1 })
    // A drop breaks everything at once.
    if (s.drop > .4 && !broken) { broken = true; for (let i = field.length - 1; i >= 0; i--) split(i) }
    if (s.drop < .1) broken = false
    for (const f of field) {
      const pace = .5 + 1.1 * s.level
      f.x = wrap(f.x + f.dx * dt * pace + 40, W) - 40; f.y = wrap(f.y + f.dy * dt * pace + 40, H) - 40; f.turn += f.spin * dt * (1 + s.mid)
      pen.beginPath()
      f.edge.forEach((e, i) => { const a = f.turn + i / f.edge.length * TAU, r = f.r * e * (1 + .13 * s.bass + .08 * s.kick); pen.lineTo(f.x + r * Math.cos(a), f.y + r * Math.sin(a)) })
      pen.closePath()
      line(pen, hue, .3 + .7 * s.bass)
    }
    for (const b of shots) {
      b.x += b.dx * dt; b.y += b.dy * dt; b.life -= dt
      const hit = field.findIndex(f => Math.hypot(f.x - b.x, f.y - b.y) < f.r)
      if (hit >= 0) { b.life = 0; split(hit) }
      pen.beginPath(); pen.moveTo(b.x - b.dx * .025, b.y - b.dy * .025); pen.lineTo(b.x, b.y)
      line(pen, '50', 1, 3.6)
    }
    for (let i = shots.length - 1; i >= 0; i--) if (shots[i].life <= 0) shots.splice(i, 1)
    while (field.length < 7) field.push(rock(random() < .5 ? -30 : W + 30, random() * H, 40 + 22 * random()))
    for (const b of bits) {
      b.x += b.dx * dt; b.y += b.dy * dt; b.life -= dt
      if (b.life <= 0) continue
      pen.beginPath(); pen.moveTo(b.x - b.long * Math.cos(b.turn), b.y - b.long * Math.sin(b.turn)); pen.lineTo(b.x + b.long * Math.cos(b.turn), b.y + b.long * Math.sin(b.turn))
      line(pen, hue, Math.min(1, b.life * 1.6), 1.8)
    }
    while (bits.length && bits[0].life <= 0) bits.shift()
    // The saucer. Treble flickers along its lights.
    if (s.energy > .6 || saucer > -60) { saucer += dt * (70 + 60 * s.mid); if (saucer > W + 60) saucer = -60 }
    if (saucer > -60) {
      const y = 84 + 26 * Math.sin(saucer * .02)
      pen.beginPath()
      pen.moveTo(saucer - 32, y); pen.lineTo(saucer + 32, y); pen.lineTo(saucer + 14, y + 12); pen.lineTo(saucer - 14, y + 12); pen.lineTo(saucer - 32, y); pen.lineTo(saucer - 13, y - 10); pen.lineTo(saucer + 13, y - 10); pen.lineTo(saucer + 32, y)
      pen.moveTo(saucer - 9, y - 10); pen.lineTo(saucer - 5, y - 20); pen.lineTo(saucer + 5, y - 20); pen.lineTo(saucer + 9, y - 10)
      line(pen, '320', .8)
      for (let i = -2; i <= 2; i++) disc(pen, saucer + i * 10, y + 5, 2 + (Math.abs(ticks % 5 - 2 - i) < .5 ? 2.5 * s.hat : 0), '#ffd9f0')
    }
    ticks = s.ticks
    pen.save()
    pen.translate(ship.x, ship.y)
    pen.rotate(ship.turn)
    if (s.mid > .08) { pen.beginPath(); pen.moveTo(-11, -6); pen.lineTo(-14 - 30 * s.mid - 7 * Math.sin(s.clock * 50), 0); pen.lineTo(-11, 6); line(pen, '28', .5 + .5 * s.mid) }
    pen.beginPath(); pen.moveTo(20, 0); pen.lineTo(-15, -13); pen.lineTo(-10, 0); pen.lineTo(-15, 13); pen.closePath()
    pen.fillStyle = '#02040c'; pen.fill()
    line(pen, '170', 1, 3)
    pen.restore()
    letters(pen, String(score).padStart(5, '0'), 34, 46, 22, 3, 'rgba(200,240,255,.92)', 9, false)
    for (let i = 0; i < 3; i++) { pen.beginPath(); pen.moveTo(44 + i * 24, 80); pen.lineTo(36 + i * 24, 102); pen.lineTo(44 + i * 24, 98); pen.lineTo(52 + i * 24, 102); pen.closePath(); line(pen, '170', .5, 2) }
  }
}

// ---------------------------------------------------------------------------------------------
// The news, live from the street. The reporter talks with the mids, the skyline is a row of level
// meters, a helicopter looks for the melody and the headline changes with the beat.
export function news(): Show {
  const ink = '#10142e', skin = '#c98558', shade = '#a9663f'
  const sky = layer(W, H, pen => {
    pen.fillStyle = fade(pen, 0, 0, 0, 400, [[0, '#241a5e'], [.45, '#8a2f86'], [.78, '#ff6a4d'], [1, '#ffc15a']])
    pen.fillRect(0, 0, W, H)
    disc(pen, 505, 268, 74, 'rgba(255,226,140,.9)')
    pen.fillStyle = 'rgba(80,30,110,.55)'
    for (let i = 0, x = -10; x < W; i++) { const w = 26 + i * 17 % 30, h = 70 + i * 53 % 95; pen.fillRect(x, 400 - h, w, h); x += w }
  })
  // Each tower is painted dark and lit; the lit one shows as high as its sound is loud.
  const towers = Array.from({ length: 8 }, (_, i) => ({ x: i * 82 - 8, wide: 70 + i * 29 % 16, high: 172 + i * 67 % 96, band: [0, 3, 1, 5, 2, 4, 1, 3][i] }))
  const city = [false, true].map(on => layer(W, 300, pen => towers.forEach((t, i) => {
    pen.fillStyle = on ? '#2b2f7a' : '#1a1a4a'
    pen.fillRect(t.x, 300 - t.high, t.wide, t.high)
    if (i % 3 === 1) pen.fillRect(t.x + t.wide / 2 - 2, 300 - t.high - 26, 4, 26)
    if (i % 3 === 2) pen.fillRect(t.x + 12, 300 - t.high - 12, t.wide - 24, 12)
    pen.fillStyle = on ? ['#ffe27a', '#5ff0e0', '#ff8fc0'][i % 3] : '#2b2b66'
    for (let y = 300 - t.high + 12; y < 292; y += 18) for (let k = 0; k < 4; k++) pen.fillRect(t.x + 9 + k * (t.wide - 13) / 4, y, (t.wide - 13) / 4 - 5, 10)
  })))
  // A long headline takes two lines, so it stays readable.
  const headlines = [
    ["ASTRA RAN OUT OF TOKENS AGAIN"],
    ["5 PROMPTS AND IT'S OUT"],
    ["THEY'RE LUCKY OPUS", "CAN'T GENERATE IMAGES"],
  ].map(rows => layer(600, 60, pen => {
    let high = rows.length > 1 ? 16 : 27
    while (rows.some(row => letterPath(row, 0, 0, high, high * .43).width > 540)) high -= .5
    rows.forEach((row, i) => letters(pen, row, 14, 30 + (i - (rows.length - 1) / 2) * 22 - high / 2, high, high * .25, ink, high * .43, false))
  }))
  const line = 'TRAFFIC MOVING IN TIME    CHANCE OF DRUMS 100 PER CENT    LOST: ONE CHORUS    SLEEP CANCELLED    '
  const long = letterPath(line, 0, 0, 15, 9.5).width + 9.5
  const ticker = layer(Math.ceil(long), 34, pen => letters(pen, line, 0, 10, 15, 4, '#ffffff', 9.5, false))
  const tag = layer(150, 40, pen => letters(pen, 'BREAKING', 75, 12, 16, 5, '#fff', 8))
  const live = layer(130, 44, pen => {
    pen.fillStyle = ink
    pen.beginPath(); pen.roundRect(0, 0, 130, 44, 8); pen.fill()
    letters(pen, 'LIVE', 82, 13, 18, 5.5, '#fff', 9)
  })
  const station = layer(150, 60, pen => {
    pen.fillStyle = ink
    pen.beginPath(); pen.roundRect(0, 0, 150, 60, 8); pen.fill()
    letters(pen, '808', 75, 11, 20, 5.5, '#fff', 13)
    letters(pen, 'NEWS', 75, 40, 10, 3.6, '#ffe27a', 15)
  })
  let hop = 0, mouth = 0, brow = 0, ear = 0, slide = 0, story = 0, since = 9, blink = 1
  const near = (from: number, to: number, dt: number, time: number) => from + (to - from) * (1 - Math.exp(-dt / time))
  return (pen, s, _time, dt) => {
    hop = near(hop, s.kick, dt, .05)
    brow = near(brow, s.snare, dt, .06)
    // Syllables: the mids open the mouth and a quick wave closes it again.
    mouth = near(mouth, s.level > .02 ? Math.min(1, s.mid * 1.5) * (.35 + .65 * Math.abs(Math.sin(s.clock * 8.3) * Math.sin(s.clock * 5.1 + 1))) : 0, dt, .035)
    ear = near(ear, s.strain > .25 ? 1 : 0, dt, .18)
    since += dt
    const now = Math.floor(s.beats / 12) % headlines.length
    if (now !== story) { story = now; since = 0 }
    blink = (blink + dt) % 3.7
    pen.drawImage(sky, 0, 0)
    // The helicopter and its light.
    const hx = 468 + 96 * wave(s.clock * .5, 1), hy = 74 + 14 * wave(s.clock, 2), aim = 1.75 + .5 * Math.sin(s.clock * .9)
    pen.save()
    pen.translate(hx, hy)
    pen.save()
    pen.rotate(aim)
    pen.fillStyle = fade(pen, 0, 0, 330, 0, [[0, `rgba(255,250,200,${.35 + .5 * s.mid})`], [1, 'rgba(255,250,200,0)']])
    pen.beginPath(); pen.moveTo(10, -4); pen.lineTo(330, -58); pen.lineTo(330, 58); pen.lineTo(10, 4); pen.fill()
    pen.restore()
    pen.rotate(.1 * wave(s.clock, 3))
    shape(pen, 'M-30-4Q-28-20 0-20Q24-20 30-2Q30 14 4 14H-14Q-28 12-30-4ZM24-8L82-16V-26L90-28L92-6L26 6Z', ink)
    shape(pen, 'M-25-4Q-22-15-6-15V-2H-25Z', '#5ff0e0')
    pen.fillRect(-3, -30, 6, 12)
    pen.fillRect(-24, 18, 46, 4)
    const spin = 20 + 44 * Math.abs(Math.sin(s.clock * 11))
    pen.fillStyle = 'rgba(16,20,46,.85)'
    pen.fillRect(-spin, -33, 2 * spin, 5)
    pen.restore()
    // The skyline.
    towers.forEach((t, i) => {
      const lift = 7 * hop * (i % 2 ? .5 : 1), y = 130 - lift, tall = t.high + 28, lit = Math.round(Math.min(1, s.bands[t.band] * 1.1) * t.high / 18) * 18
      pen.drawImage(city[0], t.x, 300 - tall, t.wide, tall, t.x, y + 300 - tall, t.wide, tall)
      if (lit > 0) pen.drawImage(city[1], t.x, 300 - lit, t.wide, lit, t.x, y + 300 - lit, t.wide, lit)
    })
    // The reporter.
    const x = 226 + 5 * wave(s.clock * .8, 1), y = 7 * hop, gust = .5 + .5 * Math.sin(s.clock * 1.7) + s.high * .8
    pen.lineJoin = pen.lineCap = 'round'
    const outlined = (path: string, fill: string, width = 9) => { const p = new Path2D(path); pen.lineWidth = width; pen.strokeStyle = ink; pen.stroke(p); pen.fillStyle = fill; pen.fill(p) }
    pen.save()
    pen.translate(x, y)
    pen.save()
    pen.translate(0, 150)
    pen.rotate(.035 * wave(s.clock, 2) + .05 * hop * (s.beats % 2 ? 1 : -1))
    // Hair behind the head, pulled sideways by the wind.
    const pull = 20 * gust
    outlined(`M-58-20Q-66-78 0-80Q66-78 60-14Q${64 + pull * .5} 26 ${78 + pull} 44Q${50 + pull * .6} 62 24 52L-40 56Q-64 44-58-20Z`, '#3a1c3f')
    pen.restore()
    outlined('M-122 400Q-124 262-72 246L-24 232H24L72 246Q124 262 122 400Z', '#ffb91f')
    shape(pen, 'M-22 190H22V240Q0 262-22 240Z', shade)
    outlined('M-24 230L0 268L24 230L34 238L10 300H-10L-34 238Z', '#f4f1ff', 5)
    outlined('M-28 226L-62 244L-46 296L-6 330L-12 288Z', '#ffd052', 6)
    outlined('M28 226L62 244L46 296L6 330L12 288Z', '#ffd052', 6)
    pen.save()
    pen.translate(0, 150)
    pen.rotate(.035 * wave(s.clock, 2) + .05 * hop * (s.beats % 2 ? 1 : -1))
    outlined('M-46-22Q-46-62 0-62Q46-62 46-22Q46 30 22 48Q0 62-22 48Q-46 30-46-22Z', skin, 7)
    shape(pen, `M-52-8Q-58-72 2-74Q60-72 53-6Q46-34 ${20 + pull * .3}-44Q-14-32-34-34Q-48-26-52-8Z`, '#3a1c3f')
    const up = 7 * brow, shut = blink < .13
    for (const side of [-1, 1]) {
      pen.lineWidth = 5.5
      pen.strokeStyle = '#3a1c3f'
      pen.beginPath(); pen.moveTo(side * 11, -17 - up); pen.quadraticCurveTo(side * 21, -23 - up, side * 32, -16 - up); pen.stroke()
      if (shut) { pen.lineWidth = 4; pen.beginPath(); pen.moveTo(side * 13, -2); pen.lineTo(side * 29, -2); pen.stroke(); continue }
      pen.beginPath(); pen.ellipse(side * 21, -2, 9.5, 8 + up * .3, 0, 0, 7); pen.fillStyle = '#fff'; pen.fill()
      disc(pen, side * 21 + 2 * wave(s.clock * .6, 4), -1, 5.2, ink)
      pen.lineWidth = 3.5
      pen.beginPath(); pen.ellipse(side * 21, -2, 10.5, 9 + up * .3, 0, Math.PI * 1.05, Math.PI * 1.95); pen.stroke()
      disc(pen, side * 31, 17, 7, 'rgba(255,90,90,.28)')
    }
    pen.lineWidth = 4
    pen.strokeStyle = shade
    pen.beginPath(); pen.moveTo(1, 2); pen.quadraticCurveTo(8, 14, -2, 15); pen.stroke()
    // Mouth: a smile when quiet, wide open on the loud notes.
    pen.beginPath(); pen.moveTo(-16, 26); pen.quadraticCurveTo(0, 30 - 4 * mouth, 16, 26); pen.quadraticCurveTo(13, 32 + 17 * mouth, 0, 34 + 18 * mouth); pen.quadraticCurveTo(-13, 32 + 17 * mouth, -16, 26)
    pen.fillStyle = '#6a1030'
    pen.fill()
    pen.lineWidth = 4
    pen.strokeStyle = '#d6335a'
    pen.stroke()
    if (mouth > .25) { pen.fillStyle = '#fff'; pen.fillRect(-10, 29, 20, 4) }
    disc(pen, 47, 2, 6, '#fff')
    pen.restore()
    // One hand holds the microphone. The other listens to the studio when the signal goes.
    const sleeve = (points: number[], width: number, color: string) => { pen.beginPath(); pen.moveTo(points[0], points[1]); pen.quadraticCurveTo(points[2], points[3], points[4], points[5]); pen.lineWidth = width; pen.strokeStyle = color; pen.stroke() }
    if (ear > .02) {
      const ex = 108 + (58 - 108) * ear, ey = 340 + (160 - 340) * ear, bend = [98, 272, 152, 268 - 20 * ear, ex + 8, ey + 14]
      sleeve(bend, 46, ink); sleeve(bend, 37, '#ffb91f')
      disc(pen, ex, ey, 19, ink); disc(pen, ex, ey, 14.5, skin)
    }
    const mic = [-98, 280, -132, 356, -42, 316]
    sleeve(mic, 48, ink); sleeve(mic, 39, '#ffb91f')
    pen.save()
    pen.translate(-22, 288 - 3 * mouth)
    pen.rotate(.12)
    pen.fillStyle = ink
    pen.beginPath(); pen.roundRect(-9, -14, 18, 84, 8); pen.fill()
    pen.beginPath(); pen.roundRect(-29, -28, 58, 36, 7); pen.fill()
    pen.fillStyle = '#e3173e'
    pen.beginPath(); pen.roundRect(-25, -24, 50, 28, 4); pen.fill()
    letters(pen, 'ECHO', 0, -16, 12, 3.4, '#fff', 4.6)
    disc(pen, 0, -44, 20, ink)
    disc(pen, 0, -44, 15.5, fade(pen, -10, -58, 10, -30, [[0, '#8d93b8'], [1, '#3a3f66']]))
    pen.restore()
    disc(pen, -30, 322, 20, ink); disc(pen, -30, 322, 15.5, skin)
    pen.restore()
    // The graphics.
    const come = 1 - Math.pow(1 - Math.min(1, since / .45), 3)
    pen.fillStyle = '#e3173e'
    pen.fillRect(30, 346 - 2 * hop, 164 + 10 * s.snare, 36)
    pen.drawImage(tag, 37, 344 - 2 * hop)
    pen.fillStyle = '#ffffff'
    pen.fillRect(30, 380, 580 * come, 52)
    pen.save()
    pen.beginPath(); pen.rect(30, 380, 580 * come, 52); pen.clip()
    pen.drawImage(headlines[story], 34 - 60 * (1 - come), 376)
    pen.restore()
    pen.fillStyle = '#14206e'
    pen.fillRect(0, 432, W, 48)
    pen.fillStyle = '#ffe27a'
    pen.fillRect(0, 432, W * Math.min(1, s.level * 1.2), 4)
    slide = (slide + dt * (60 + 60 * s.level)) % long
    for (let at = -slide; at < W; at += long) pen.drawImage(ticker, at, 439)
    pen.drawImage(live, 30, 52)
    disc(pen, 52, 74, 8 + 3 * hop, '#ff2f4e')
    pen.drawImage(station, 460, 308)
  }
}

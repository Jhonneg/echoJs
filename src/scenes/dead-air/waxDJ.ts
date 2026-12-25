import { disc, letters, shape, wave, type Pen } from './paint.ts'
import type { Signal } from './signal.ts'
import type { Performance } from './waxMotion.ts'

const ink = '#120a24', orange = '#ff5a2e', red = '#bc2534', gold = '#ffcf45'
const skin = '#f6ae79', shade = '#c66050'

function cel(pen: Pen, path: string, color: string, width = 6) {
  const outline = new Path2D(path)
  pen.fillStyle = color
  pen.fill(outline)
  pen.strokeStyle = ink
  pen.lineWidth = width
  pen.stroke(outline)
}

// The shoulders move ahead of the head. Tilt the visor and the face
// together on a nod, leaving the cap and the ear cups on the skull.
export function drawDJ(pen: Pen, p: Performance, s: Signal, hue: number) {
  const dip = Math.sin(Math.PI * p.scratch)
  const sway = 14 * p.lean + 5 * wave(s.clock, 1) - 14 * dip
  const x = 320 + sway, y = 228 + 11 * p.hop - 6 * p.raise
  const roll = .12 * p.lean - .09 * p.raise - .09 * dip
  pen.save()
  pen.lineJoin = pen.lineCap = 'round'
  pen.translate(x, y)
  pen.rotate(roll)
  cel(pen, 'M-94 124L-84 17Q-84-14-55-20L-32-29H36L68-17Q85-8 85 24L95 124Z', orange, 8)
  shape(pen, 'M-90 110L-75 21L-55 100L-23 109ZM64 88L77 24L92 114H28Z', red)
  cel(pen, 'M0 3Q-73 0-65-31Q-59-57-3-48Q66-58 67-28Q62-4 0 3Z', red)
  shape(pen, 'M-60-25Q-56-4-7 0Q-45 8-60-25M63-25Q53-4 7 0Q47 7 63-25', '#ff9952')
  letters(pen, 'BIDU', 0, 32, 25, 8, '#fff3cf', 14)
  for (const side of [-1, 1]) {
    const dx = 24 * side, swing = 8 * p.lean - 6 * p.pull
    pen.strokeStyle = ink
    pen.lineWidth = 4
    pen.beginPath()
    pen.moveTo(dx, -3)
    pen.lineTo(dx + swing, 18)
    pen.stroke()
    disc(pen, dx + swing, 18, 3.5, gold)
  }
  pen.restore()

  pen.save()
  pen.translate(x + 9 * p.lean - 7 * dip, y - 77 + 12 * p.nod + 5 * dip)
  pen.rotate(roll + .09 * wave(s.clock, 2) + .09 * p.lean)
  // Headphones, jaw, cap and its embroidered lightning bolt.
  cel(pen, 'M-62 6V-11A62 62 0 0 1 62-11V6H52V-9A52 52 0 0 0-52-9V6Z', gold, 5)
  cel(pen, 'M-49-20Q-51 23-37 39Q-19 57 0 57Q22 57 39 36Q50 20 48-22Z', skin, 7)
  shape(pen, 'M-46-10L-24 14Q-26 43 8 53Q-44 57-46-10', shade)
  cel(pen, 'M-54-10Q-54-67 0-67Q53-67 54-10Z', '#1fd6e8')
  shape(pen, 'M-51-16Q-48-57-15-62Q-32-48-32-16Z', '#0a99be')
  shape(pen, 'M8-62Q39-59 48-28L39-32Q34-51 8-62', '#aeffff')
  const look = 7 * p.lean - 9 * dip
  pen.save()
  pen.translate(look, 7 * p.nod + 4 * dip - 4 * p.raise)
  shape(pen, 'M2-58L-14-39H-4L-8-29L13-48H3L10-58Z', '#fff6bc')
  cel(pen, 'M-55-15Q0-34 55-15L61-6Q62 0 51-2Q0-13-52-2Q-62 0-61-6Z', '#0f9fc0', 5)
  shape(pen, 'M-52-12Q-7-29 48-14Q-4-21-52-8Z', '#74ffff')
  // Three live bars per lens, in the same order as the mixer.
  shape(pen, 'M-42 0H42L39 14Q37 25 24 25Q9 25 6 14L4 9H-4L-6 14Q-9 25-24 25Q-37 25-39 14Z', ink)
  pen.fillStyle = `hsl(${hue + 120},100%,75%)`
  for (let i = 0; i < 6; i++) {
    const h = 4 + 11 * s.bands[i]
    pen.fillRect((i < 3 ? -34 : 12) + (i % 3) * 8, 19 - h, 6, h)
  }
  const grin = 5 + 8 * p.raise + 3 * s.snare
  cel(pen, `M-14 30Q0 34 15 28Q1 ${41 + grin} -14 30Z`, '#fff5df', 3.5)
  pen.restore()

  for (const side of [-1, 1]) {
    pen.save()
    pen.translate(55 * side, 7)
    pen.rotate(.13 * side)
    cel(pen, 'M-10-19Q-10-25-3-25H4Q14-25 14-13V14Q14 23 5 23H-3Q-10 23-10 14Z', gold)
    shape(pen, 'M-7 5Q-3 17 11 6V15Q8 21-6 19Z', '#f48328')
    pen.restore()
  }
  pen.restore()
  return { x, y, roll }
}

// One sleeve bends down to the vinyl while the other swings out to the crowd.
// Keep wrists on the decks as the shoulders rock.
export function drawArms(pen: Pen, p: Performance, shoulders: ReturnType<typeof drawDJ>) {
  const { x, y, roll } = shoulders
  const raise = p.raise
  const angle = -2.03 + p.pull
  for (const side of [-1, 1]) {
    const left = side < 0
    const sx = x + side * 72, sy = y + 11 + side * roll * 72
    const ex = left ? 169 + 13 * p.pull : 462 + 17 * raise
    const ey = left ? 268 + 11 * p.hop : 264 - 59 * raise + 9 * p.hop
    const wx = left ? 158 + 79 * Math.cos(angle) : 448 + 57 * raise + 72 * Math.sin(Math.PI * raise)
    const wy = left ? 366 + 29 * Math.sin(angle) - 21 - 2 * p.hop : 331 - (189 + 15 * p.hop) * raise
    pen.lineCap = pen.lineJoin = 'round'
    for (const [color, width, dy] of [[ink, 54, 0], [red, 41, 0], [orange, 34, -4]] as const) {
      pen.strokeStyle = color
      pen.lineWidth = width
      pen.beginPath()
      pen.moveTo(sx, sy + dy)
      pen.lineTo(ex, ey + dy)
      pen.lineTo(wx, wy + dy)
      pen.stroke()
    }
    pen.save()
    pen.translate(wx, wy)
    pen.rotate(Math.atan2(ex - wx, wy - ey))
    cel(pen, 'M-22-18H22V2H-22Z', red, 5)
    pen.fillStyle = gold
    pen.fillRect(-19, -11, 38, 5)
    if (left) pen.rotate(-.38 + .42 * p.pull)
    else pen.scale(-1, 1)
    // The fingers curl as the wrist turns. Extend the index on the way up.
    if (!left && raise > .5) {
      const tip = 35 + 23 * (raise - .5) * 2
      cel(pen, `M-15 2L-23 17Q-27 34-14 34H5V${tip}Q12 ${tip + 7} 16 ${tip}V26L21 21L15 2Z`, skin, 5)
      shape(pen, 'M-21 21L-1 29L-11 32Q-23 32-21 21', shade)
      cel(pen, 'M18 9Q29 22 9 25L-1 21Q-4 15 4 14L12 15', skin, 4)
    } else {
      cel(pen, 'M-15 1L-23 19Q-26 29-18 29Q-14 36-7 33Q-2 40 5 32Q14 35 15 22L23 19Q29 14 21 10L14 1Z', skin, 5)
      shape(pen, 'M-19 27L-13 15L-16 29ZM-9 32L-4 17L-5 33ZM3 32L6 17L7 30Z', ink)
    }
    pen.restore()
  }
}

// The performers and the crowd: jointed silhouettes, so a pose can follow the music.
import { layer, seeded, type Pen } from './paint.ts'

// Angles are measured from hanging straight down, outward: 0 down, 1.57 sideways, 3.14 up.
export interface Pose { sway: number, lean: number, bend: number, step: number, nod: number, left: readonly [number, number], right: readonly [number, number] }
export const standing: Pose = { sway: 0, lean: 0, bend: 0, step: .4, nod: 0, left: [.25, .1], right: [.25, .1] }

// One figure in one colour. `y` is the floor and `h` the height. Returns where the hands are.
function person(pen: Pen, x: number, y: number, h: number, p: Pose, color: string) {
  const hipX = x + p.sway * h, hipY = y - h * (.48 - .12 * p.bend), topX = hipX + p.lean * h, topY = hipY - h * .3
  pen.fillStyle = pen.strokeStyle = color
  pen.lineCap = pen.lineJoin = 'round'
  pen.lineWidth = h * .082
  for (const side of [-1, 1]) {
    const footX = x + side * h * (.05 + .16 * p.step)
    pen.beginPath()
    pen.moveTo(hipX + side * h * .045, hipY)
    pen.lineTo((hipX + footX) / 2 + side * h * (.02 + .16 * p.bend), (hipY + y) / 2 - h * .02)
    pen.lineTo(footX, y - h * .03)
    pen.stroke()
    pen.fillRect(footX - h * (side < 0 ? .085 : .035), y - h * .045, h * .12, h * .045)
  }
  pen.lineWidth = h * .05
  pen.beginPath()
  pen.moveTo(topX - h * .11, topY + h * .01)
  pen.lineTo(topX + h * .11, topY + h * .01)
  pen.lineTo(hipX + h * .07, hipY + h * .02)
  pen.lineTo(hipX - h * .07, hipY + h * .02)
  pen.closePath()
  pen.fill()
  pen.stroke()
  pen.lineWidth = h * .055
  const hands = ([[-1, p.left], [1, p.right]] as const).map(([side, [upper, lower]]) => {
    const sx = topX + side * h * .125, sy = topY + h * .02, ex = sx + side * h * .165 * Math.sin(upper), ey = sy + h * .165 * Math.cos(upper)
    const hand = { x: ex + side * h * .16 * Math.sin(lower), y: ey + h * .16 * Math.cos(lower) }
    pen.beginPath()
    pen.moveTo(sx, sy)
    pen.lineTo(ex, ey)
    pen.lineTo(hand.x, hand.y)
    pen.stroke()
    return hand
  })
  const headX = topX + (p.lean * .4 + p.nod) * h, headY = topY - h * (.115 - .3 * Math.abs(p.nod)), r = h * .068
  pen.lineWidth = h * .05
  pen.beginPath(); pen.moveTo(topX, topY); pen.lineTo(headX, headY); pen.stroke()
  pen.beginPath(); pen.ellipse(headX, headY, r, r * 1.16, p.nod * 2, 0, 7); pen.fill()
  pen.beginPath()
  // A cap.
  pen.arc(headX, headY - r * .2, r * 1.12, Math.PI, 0)
  pen.rect(headX, headY - r * .4, r * 2, r * .36)
  pen.fill()
  return { left: hands[0], right: hands[1], head: { x: headX, y: headY }, chest: { x: topX, y: topY }, hip: { x: hipX, y: hipY } }
}

// A figure lit from behind: a coloured edge, then the dark shape over it.
export function lit(pen: Pen, x: number, y: number, h: number, p: Pose, color: string, edge: string, by = 2.5) {
  person(pen, x - by, y - by * .6, h, p, edge)
  person(pen, x + by, y - by * .6, h, p, edge)
  return person(pen, x, y, h, p, color)
}

// A row of people from behind, painted once in two poses that take turns.
export function crowd(seed: number, width: number, r: number, raised: number, color: string, edge: string) {
  // Keep the hand positions alongside each pose for the live glow sticks.
  const hands: { x: number, y: number, side: number }[][] = [[], []]
  const pictures = [0, 1].map(turn => layer(width, 260, pen => {
    for (const [tint, dx, dy] of [[edge, 0, -r * .14], [color, 0, 0]] as const) {
      const random = seeded(seed)
      pen.fillStyle = pen.strokeStyle = tint
      pen.lineCap = pen.lineJoin = 'round'
      for (let x = -r; x < width + r; x += r * (2.2 + random() * .9)) {
        const y = 128 + random() * r * 1.1 + dy, up = random() < raised, both = random() < .5, lean = (random() - .5) * .5, turned = random() < .5 ? turn : 1 - turn, bun = random()
        pen.beginPath(); pen.ellipse(x + dx, y, r * .74, r * .9, 0, 0, 7); pen.fill()
        if (bun > .8) { pen.beginPath(); pen.arc(x + dx, y - r, r * .42, 0, 7); pen.fill() }
        else if (bun < .3) { pen.beginPath(); pen.ellipse(x + dx, y + r * .4, r * .95, r * 1.2, 0, 0, 7); pen.fill() }
        pen.beginPath()
        pen.moveTo(x - r * 1.45 + dx, 262)
        pen.lineTo(x - r * 1.4 + dx, y + r * 1.9)
        pen.quadraticCurveTo(x - r * 1.2 + dx, y + r * 1.05, x + dx, y + r * .95)
        pen.quadraticCurveTo(x + r * 1.2 + dx, y + r * 1.05, x + r * 1.4 + dx, y + r * 1.9)
        pen.lineTo(x + r * 1.45 + dx, 262)
        pen.fill()
        if (up) for (const side of both ? [-1, 1] : [random() < .5 ? -1 : 1]) {
          const reach = turned ? 1 : .72, hx = x + side * r * (1.1 + lean) + dx, hy = y - r * 2.5 * reach
          if (tint === color && (side === 1 || !both)) hands[turn].push({ x: hx, y: hy - r * .4, side })
          pen.lineWidth = r * .52
          pen.beginPath(); pen.moveTo(x + side * r * 1.15 + dx, y + r * 1.4); pen.lineTo(x + side * r * (1.6 - turned * .25) + dx, y - r * .4 * reach); pen.lineTo(hx, hy); pen.stroke()
          pen.beginPath(); pen.arc(hx, hy - r * .15, r * .36, 0, 7); pen.fill()
        }
      }
    }
  }))
  return pictures.map((picture, i) => ({ picture, hands: hands[i] }))
}

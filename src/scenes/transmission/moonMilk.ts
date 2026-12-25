import type { Broadcast } from './broadcast'

const ink = '#271536', milk = '#fff2cd', red = '#f53446', blue = '#2552d8', gold = '#ffdf45'
const stars = [[107,113,24],[260,76,15],[549,84,30],[574,291,20],[289,384,26],[84,346,12]]

function shape(data: string, color: string) {
  return { path: new Path2D(data), color }
}

function mascot() {
  return [
    shape('M-68 -65 L-41 -106 H52 L75 -67 V83 L49 102 H-68Z', milk),
    shape('M-42 -119 H52 V-103 H-42Z', blue),
    shape('M-67 -65 H49 L75 -67 L52 -105 L25 -92Z', blue),
    shape('M49 -65 L75 -67 V82 L49 101Z', '#9ccde4'),
    shape('M-68 25 Q-53 15 -26 27 T20 28 Q38 19 49 23 V102 H-68Z', blue),
    shape('M-25 42 A27 27 0 1 0 15 71 Q-20 77 -25 42Z', gold),
    shape('M-3 38 L1 48 L12 50 L4 56 L5 66 L-3 60 L-13 65 L-10 55 L-18 48 L-7 48Z', gold),
    shape('M-36 -12 Q-14 -4 9 -12 Q4 14 -14 12 Q-30 12 -36 -12Z', red),
  ]
}

// A hand-drawn cel. Keep outlines local to the rotating carton and each shoe.
export function createMoonMilk() {
  const body = mascot()
  const shoe = shape('M-17 -14 Q12 -20 26 -4 Q37 16 16 18 H-25 Q-34 6 -17 -14Z', red)
  const sparkle = shape('M0 -1 Q.12 -.14 .88 0 Q.12 .14 0 1 Q-.12 .14 -.88 0 Q-.12 -.14 0 -1Z', gold)
  return function moonMilk(c: CanvasRenderingContext2D, b: Broadcast) {
    const t = b.time
    const stride = Math.sin(6*t)
    c.save()
    c.lineJoin = c.lineCap = 'round'
    c.fillStyle = '#ff4363'
    c.fillRect(0,0,640,480)
    c.save()
    c.translate(405,242)
    c.rotate(t*.14)
    c.fillStyle = '#ff8338'
    for (let i=0; i<19; i++) {
      c.beginPath()
      c.moveTo(0,0)
      c.lineTo(600,0)
      c.lineTo(600,96)
      c.fill()
      c.rotate(Math.PI*2/19)
    }
    c.restore()
    c.beginPath()
    c.ellipse(322,255,294,82,-.35,0,Math.PI*2)
    c.lineWidth = 19
    c.strokeStyle = '#38e4cb'
    c.stroke()

    function paint(piece: ReturnType<typeof shape>, width: number) {
      c.fillStyle = piece.color
      c.strokeStyle = ink
      c.lineWidth = width
      c.fill(piece.path)
      c.stroke(piece.path)
    }
    for (const [x,y,size] of stars) {
      c.save()
      const r = size * (.9 + .28*b.high + .17*Math.sin(4*t+x))
      c.translate(x,y)
      c.scale(r,r)
      paint(sparkle, 2.6/r)
      c.restore()
    }
    c.save()
    c.translate(191,234-10*b.low)
    c.rotate(-.15)
    c.transform(1,0,-.19,1,0,0)
    c.font = 'italic 1000 86px sans-serif'
    c.textAlign = 'center'
    for (const [i,word] of ['MOON','MILK'].entries()) {
      const y = i*78 + Math.sin(4*t+i)*4
      c.lineWidth = 10
      c.strokeStyle = '#b2134b'
      c.strokeText(word,3,y+7,239)
      c.fillStyle = '#b2134b'
      c.fillText(word,3,y+7,239)
      c.strokeStyle = milk
      c.lineWidth = 3
      c.strokeText(word,0,y,239)
      c.fillStyle = milk
      c.fillText(word,0,y,239)
    }
    c.restore()

    c.translate(438,234-24*b.low-9*Math.abs(stride))
    c.rotate(.16 + .12*stride)
    for (const side of [-1,1]) {
      const swing = side*stride
      const foot = 133+17*swing
      c.lineWidth = 13
      c.strokeStyle = ink
      c.beginPath()
      c.moveTo(25*side,80)
      c.quadraticCurveTo(39*side,115,side*55,foot)
      c.stroke()
      c.save()
      c.translate(56*side,foot)
      c.scale(side,1)
      c.rotate(.25*swing)
      paint(shoe,5)
      c.strokeStyle = milk
      c.lineWidth = 5
      c.beginPath()
      c.moveTo(-21,10)
      c.lineTo(21,10)
      c.stroke()
      c.restore()
      const fist = side*56 - 17*swing - 14*b.mid
      c.beginPath()
      c.moveTo(56*side,-5)
      c.quadraticCurveTo(113*side,-33,103*side,fist)
      c.lineWidth = 12
      c.strokeStyle = ink
      c.stroke()
      c.beginPath()
      c.arc(103*side,fist,19,0,2*Math.PI)
      c.fillStyle = milk
      c.fill()
      c.lineWidth = 5
      c.stroke()
    }
    for (const part of body) paint(part,4)
    for (const x of [-36, 8]) {
      c.fillStyle = ink
      c.beginPath()
      c.ellipse(x,-34,8,14,0,0,Math.PI*2)
      c.fill()
      c.fillStyle = milk
      c.beginPath()
      c.arc(x+2,-40,3,0,Math.PI*2)
      c.fill()
    }
    c.restore()
  }
}

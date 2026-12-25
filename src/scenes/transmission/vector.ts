import type { Broadcast } from './broadcast'

const turn = 2 * Math.PI

// A plotter-style station ident. Draw a trail of ellipses around a looping
// plane curve, with the same ink at each end of the path.
export function vector(c: CanvasRenderingContext2D, b: Broadcast) {
  const t = b.time
  c.save()
  const sky = c.createLinearGradient(0,0,0,480)
  sky.addColorStop(0, '#020421')
  sky.addColorStop(.48, '#190947')
  sky.addColorStop(.68, '#8627a9')
  sky.addColorStop(.72, '#fc589d')
  sky.addColorStop(.725, '#35145d')
  sky.addColorStop(1, '#080421')
  c.fillStyle = sky
  c.fillRect(0,0,640,480)

  c.fillStyle = '#c3eeff'
  for (let i = 1; i <= 90; i++) {
    const x = (i*117 + t*6) % 640
    const y = (i*i*37) % 331
    const size = (1.8 + 1.1*Math.sin(i + t*3)) * (1 + b.high)
    c.fillRect(x-size,y-1,size*2,2)
    c.fillRect(x-1,y-size,2,size*2)
  }

  c.lineWidth = 2
  c.strokeStyle = '#ea57fb'
  c.beginPath()
  for (let i = -14; i <= 14; i++) {
    c.moveTo(320+i*23,347)
    c.lineTo(320+i*106,480)
  }
  for (let i = 0; i < 8; i++) {
    const y = 347 + 134*((i + (t*2 % 1))/8)**2
    c.moveTo(0,y)
    c.lineTo(640,y)
  }
  c.stroke()

  c.translate(320,204)
  c.rotate(.48*t + .34*b.mid)
  const scale = 49 + 7*b.low
  for (let i = 0; i < 72; i++) {
    const a = turn * (i/72 + t*.038)
    const x = scale * (Math.sin(a) + 2*Math.sin(2*a))
    const y = scale * (Math.cos(a) - 2*Math.cos(2*a))
    const radius = 38 + 11*Math.sin(3*a+t*2) + 7*b.low
    c.beginPath()
    c.ellipse(x,y,radius,radius*.73,a*2,0,turn)
    c.fillStyle = '#0a0a3c'
    c.fill()
    c.strokeStyle = `hsl(${186+39*Math.sin(a-t)+26*b.mid} 100% 72%)`
    c.lineWidth = 3.6
    c.stroke()
  }
  c.restore()
}

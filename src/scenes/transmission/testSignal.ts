import type { Broadcast } from './broadcast'

const bars = ['#fff5d5','#ffce42','#36ded8','#87de64','#f55abb','#fa4841','#5045ec']
const ink = '#10162d'
const paper = '#fff5dc'

// A 640 × 480 station calibration card. The dial, trace and corner meters
// follow different bands, with the call sign kept clear in the center.
export function testSignal(c: CanvasRenderingContext2D, b: Broadcast) {
  c.fillStyle = ink
  c.fillRect(0,0,640,480)
  c.fillStyle = '#6e8099'
  for (let x = 0; x < 640; x += 32) c.fillRect(x,0,2,480)
  for (let y = 16; y < 480; y += 32) c.fillRect(0,y,640,2)
  for (const x of [62, 556]) {
    for (let i = 0; i < 14; i++) {
      c.fillStyle = i < 2 + 12*b.high ? bars[i < 10 ? 2 : 5] : '#324361'
      c.fillRect(x,341-i*16,22,10)
    }
  }
  c.save()
  c.translate(320,240)
  c.fillStyle = ink
  c.strokeStyle = paper
  c.lineWidth = 5
  c.beginPath()
  c.arc(0,0,199,0,2*Math.PI)
  c.fill()
  c.stroke()
  for (let i = 0; i < 80; i++) {
    c.fillStyle = i%5 ? paper : '#ff6352'
    c.fillRect(-1.5,-194,3,i%5 ? 7 : 16)
    c.rotate(Math.PI/40)
  }
  c.beginPath()
  c.arc(0,0,166+9*b.low,0,2*Math.PI)
  c.clip()
  c.fillStyle = paper
  c.fillRect(-180,-180,360,360)
  bars.forEach((color,i) => {
    c.fillStyle = color
    c.fillRect(-182+52*i,-114,52,85)
    c.fillStyle = 'hsl(220 10% '+(10+13*i)+'%)'
    c.fillRect(-182+52*i,110,52,28)
  })
  c.fillStyle = ink
  c.fillRect(-180,-25,360,130)
  c.textAlign = 'center'
  c.font = 'bold 21px monospace'
  c.fillText('CH 01',0,-128)
  c.fillStyle = paper
  c.font = '900 45px sans-serif'
  c.fillText('BIDU TV',0,21)
  c.strokeStyle = '#64fff4'
  c.lineWidth = 4
  c.beginPath()
  for (let x = -176; x <= 176; x += 2) {
    const y = Math.sin(.078*x - 5*b.time) * Math.cos(.025*x + b.time)
    c.lineTo(x,66+y*(11+23*b.mid))
  }
  c.stroke()
  c.restore()
}

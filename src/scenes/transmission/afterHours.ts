import type { Broadcast } from './broadcast'

type Pen = CanvasRenderingContext2D
const ink = '#060609'
const silver = '#eeeeed'

function paint(c: Pen, color: string | CanvasGradient, path: string) {
  c.fillStyle = color
  c.fill(new Path2D(path))
}

function halo(c: Pen, x: number, y: number, radius: number, strength: number) {
  const light = c.createRadialGradient(x,y,0,x,y,radius)
  light.addColorStop(0, 'rgba(255,255,255,' + strength + ')')
  light.addColorStop(1, 'rgba(255,255,255,0)')
  c.fillStyle = light
  c.fillRect(x-radius,y-radius,2*radius,2*radius)
}

// Paint the street once, up to the far curb. The opening between the
// tenements frames the figure even when the picture is small.
function street() {
  const plate = document.createElement('canvas')
  plate.width = 640
  plate.height = 324
  const c = plate.getContext('2d')!
  const sky = c.createLinearGradient(0,0,0,309)
  sky.addColorStop(0,'#26262c')
  sky.addColorStop(.6,'#bababe')
  sky.addColorStop(1,'#ffffff')
  c.fillStyle = sky
  c.fillRect(0,0,640,324)
  halo(c,359,134,145,.48)
  paint(c,'#68686d','M248 282V138H291V187H311V124H331V89H341V69H349L352 21L355 69H362V89H372V124H384V176H402V148H436V282Z')
  for (let i=0; i<7; i++) {
    c.fillStyle = i%2 ? '#8f8f93' : '#424247'
    c.fillRect(331+i*6,124-Math.min(2,i,6-i)*16,4,143)
    c.fillStyle = '#d4d4d7'
    for (let j=0; j<14; j++) if ((i*3+j*j)%7 < 3) c.fillRect(331+i*6,129+j*8,3,4)
  }
  paint(c,'#424249','M181 302V96H212V77H231V110H244V160H271V213H311V271H361V222H385V190H411V118H465V302Z')
  for (const x of [207,223,241,389,402,417,433]) {
    c.fillStyle = '#c7c7c9'
    for (let i=0; i<9; i++) if ((x+i*3)%5 < 3) c.fillRect(x,193+i*11,6,7)
  }
  const fog = c.createLinearGradient(0,98,0,317)
  fog.addColorStop(0,'#ffffff00')
  fog.addColorStop(1,'#ffffff')
  c.fillStyle = fog
  c.fillRect(0,98,640,226)

  // Sharp, oblique blocks of windows and iron fire escapes.
  paint(c,ink,'M0 0H142V42L200 89V103L192 102V310L0 331Z M640 0H514V49L439 109V126L449 121V312L640 328Z')
  paint(c,'#25252b','M71 13L190 101V307L71 319Z M450 120L584 34V316L450 309Z')
  for (const side of [-1,1]) {
    c.save()
    c.translate(side < 0 ? 191 : 449,0)
    c.scale(side,1)
    for (let i=0; i<5; i++) {
      for (let j=0; j<4; j++) {
        const y = 129 + j*44 - i*(15-j*4)
        const x = 9+i*26
        c.fillStyle = (i*5+j+side)%4 === 1 ? '#bdbdc1' : ink
        c.fillRect(x,y,13+i*2,25+i*4)
        c.fillStyle = '#16161a'
        c.fillRect(x,y+9+i,21,3)
        c.fillRect(x+6+i,y,2,25+i*4)
      }
    }
    c.restore()
  }
  paint(c,ink,'M0 54L176 134V143L0 76Z M0 169L176 208V218L0 188Z M50 89L69 95L167 211L150 207Z M161 214L173 216L69 304H50Z M0 269L161 288V302L0 296Z')
  c.strokeStyle = ink
  c.lineWidth = 4
  c.stroke(new Path2D('M0 19L176 103V139 M0 137L176 178V211 M136 3Q313 121 498 36 M123 0Q313 94 541 19 M407 61L444 155'))
  c.lineWidth = 2
  for (let x=12; x<176; x+=12) {
    c.fillStyle = ink
    c.fillRect(x,19+x*.48,3,39)
    c.fillRect(x,138+x*.23,3,37)
  }
  paint(c,ink,'M0 315L208 304H257V312L0 342Z M401 304L640 310V327L401 313Z M490 259L640 209V338L500 315Z')
  paint(c,silver,'M503 268L640 231V235L503 270Z M519 277L561 268V311L519 309Z M568 267L625 255V313L568 311Z')
  paint(c,ink,'M534 270H539V312H534Z M594 258H601V314H594Z M510 285L640 268V272L510 288Z')
  return plate
}

function hotel(c: Pen, mids: number) {
  c.save()
  c.translate(476,45)
  c.rotate(.045)
  halo(c,0,102,148,.08+.36*mids)
  c.fillStyle = ink
  c.fillRect(-34,-8,68,206)
  c.globalAlpha = .53 + .47*mids
  c.strokeStyle = silver
  c.lineWidth = 3
  c.strokeRect(-27,-2,54,192)
  c.font = '900 38px sans-serif'
  c.textAlign = 'center'
  c.fillStyle = '#fff'
  for (let i=0; i<5; i++) c.fillText('HOTEL'[i],0,33+36*i)
  c.restore()
}

function rain(c: Pen, time: number, highs: number) {
  c.strokeStyle = '#fff'
  for (let layer=0; layer<2; layer++) {
    c.beginPath()
    c.globalAlpha = .26 + highs*.44 + layer*.18
    c.lineWidth = layer ? 2.5 : 1.25
    for (let i=1; i<=200-layer*145; i++) {
      const y = (i*173 + time*(401 + (i%7)*21 + layer*330))%535 - 45
      const x = (i*311 + 144 - y*.27)%680
      const length = (9 + i%12 + layer*19) * (1 + .5*highs)
      c.moveTo(x,y)
      c.lineTo(x-length*.27,y+length)
    }
    c.stroke()
  }
}

function puddles(c: Pen, t: number, highs: number) {
  // Broken reflections and rings across the wet asphalt.
  for (let i=1; i<=175; i++) {
    const x = i*173%640
    const y = 324 + i*41%156
    c.fillStyle = i%3 ? '#040406aa' : '#ffffffbd'
    c.fillRect(x+6*Math.sin(t*3+i),y,4+i%39,1+i%3)
  }
  c.strokeStyle = silver
  c.lineWidth = 1.6
  for (let i=1; i<=17; i++) {
    const a = (t*1.8+i*.31)%1
    c.globalAlpha = (1-a)*(.48+.52*highs)
    c.beginPath()
    c.ellipse(i*139%640,338+i*29%132,4+26*a,1+4*a,0,0,2*Math.PI)
    c.stroke()
  }
}

// Construct the moving cels once. The road reflects the car and the sign
// from the same frame, before the nearer pool of light and coat go in.
export function createAfterHours() {
  let plate: HTMLCanvasElement | undefined
  const headlights = new Path2D('M5 -19L-212 -9L-220 12L5 -12Z')
  const beam = new Path2D('M214 84H259L446 363Q270 418 99 367Z')
  const shadow = new Path2D('M124 365H156L90 480H15Z M250 480L287 395H307L304 439L332 445L333 396H353L416 480Z')
  const sedan = new Path2D('M0 0V-16Q0 -22 12 -24L48 -28L66 -45Q72 -51 96 -50Q118 -49 132 -31L150 -21Q163 -16 160 -2L148 0Z')
  const windows = new Path2D('M57 -29L72 -44L90 -46V-29Z M96 -46Q113 -45 124 -29H96Z')
  const lamp = new Path2D('M125 368L130 340H134V102Q134 46 200 46Q241 45 243 73L268 84H205L233 73Q233 55 201 55Q145 55 145 102V340H150L155 368Z')
  const legs = new Path2D('M-22 -66L-25 -30L-22 -10L-26 -6L-35 -4L-36 1H-9L-8 -9L-4 -12L-5 -20L4 -54L13 -23L12 -14L16 -10L16 1H45L42 -4L34 -8L33 -25L29 -64Z')
  const coat = new Path2D('M-15 -211L-12 -192L-30 -197L-21 -180L-41 -172Q-48 -171 -49 -148L-55 -125L-49 -117L-40 -101L-52 -61L-9 -54L2 -78L0 -54L49 -59L34 -115L44 -110L53 -134L45 -159Q42 -171 20 -179L27 -195L14 -192L18 -198L22 -198L19 -205L20 -214Z')
  const brim = new Path2D('M-47 -215Q-41 -211 -23 -219L-17 -240Q-12 -246 -5 -241Q5 -239 13 -244Q21 -245 22 -222Q47 -222 46 -216Q23 -211 -14 -207Q-36 -206 -47 -215Z')
  const folds = new Path2D('M-41 -168L-21 -178L-6 -170L-24 -174Z M-37 -152L-31 -126L-40 -138Z M-45 -125L-36 -119L-32 -114Z M-32 -85L-25 -115L-21 -105Z M-29 -138L27 -131L-30 -134Z M-32 -118L9 -115L-31 -114Z M32 -145L32 -119L39 -116L35 -127Z M-19 -219L-18 -224L20 -226Z M14 -186L23 -193L19 -181Z M-29 -61L-15 -95L-23 -61Z M-19 -27L-19 -53L-14 -53Z M-20 -186L-5 -180L-19 -183Z')
  const tail = new Path2D('M-30 -120Q-46 -75 -75 -66L-37 -58L-18 -108Z')

  return function afterHours(c: Pen, b: Broadcast) {
    const t = b.time
    plate ??= street()
    c.save()
    c.drawImage(plate,0,0)
    hotel(c,b.mid)

    // A sedan crosses behind the figure, its headlamps reaching ahead.
    const carX = 875 - (b.elapsed % 8)*235
    if (carX > -165) {
      c.save()
      c.translate(carX,310)
      const beamLight = c.createLinearGradient(-220,0,0,0)
      beamLight.addColorStop(0,'#ffffff00')
      beamLight.addColorStop(1,'#ffffffff')
      c.fillStyle = beamLight
      c.fill(headlights)
      c.fillStyle = '#18181c'
      c.fill(sedan)
      for (const x of [29,133]) {
        c.beginPath()
        c.fillStyle = '#18181c'
        c.arc(x,0,12,0,Math.PI*2)
        c.fill()
        c.fillStyle = '#626267'
        c.beginPath()
        c.arc(x,0,5,0,Math.PI*2)
        c.fill()
      }
      c.fillStyle = silver
      c.fill(windows)
      c.fillRect(0,-18,8,7)
      c.fillRect(18,-11,127,2)
      halo(c,2,-14,27,1)
      c.restore()
    }

    // Mirror only the street, before painting the ripples and foreground.
    c.fillStyle = '#101014'
    c.fillRect(0,324,640,156)
    c.save()
    c.translate(0,324)
    c.scale(1,-.5)
    c.globalAlpha = .58
    c.drawImage(c.canvas,0,0,640,324,0,-324,640,324)
    c.restore()

    const light = c.createLinearGradient(0,84,0,390)
    light.addColorStop(0,'#ffffffed')
    light.addColorStop(1,'#ffffff55')
    c.fillStyle = light
    c.fill(beam)
    c.fillStyle = ink
    c.fill(lamp)
    halo(c,237,88,70,.55+.28*b.low)
    c.fillStyle = '#fff'
    c.fillRect(214,84,45,6)
    c.save()
    c.translate(282,367)
    c.scale(175+62*b.low,35+22*b.low)
    const pool = c.createRadialGradient(0,0,0,0,0,1)
    pool.addColorStop(0,'#ffffff')
    pool.addColorStop(.62,'#ffffffe0')
    pool.addColorStop(1,'#ffffff00')
    c.fillStyle = pool
    c.fillRect(-1,-1,2,2)
    c.restore()
    c.fillStyle = ink
    c.fill(shadow)
    puddles(c,t,b.high)
    c.globalAlpha = 1

    c.save()
    c.translate(314,397)
    c.fillStyle = ink
    c.fill(legs)
    c.fill(coat)
    c.fill(brim)
    c.save()
    c.translate(-26,-116)
    c.rotate(.13*Math.sin(3*t)+.045*Math.sin(7*t))
    c.translate(26,116)
    c.fill(tail)
    c.restore()
    c.fillStyle = '#77777c'
    c.fill(folds)
    c.restore()
    rain(c,t,b.high)
    c.restore()
  }
}

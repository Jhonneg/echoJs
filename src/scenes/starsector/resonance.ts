import type { Flight } from './flight'

// "Subspace Resonance": the cockpit's name for the song-structure readout. FIELD is section
// loudness, PRESSURE the build-up and RUPTURE marks each drop, over the last minute.
export const RESONANCE = {
  samples: 600, // 60 s
  interval: 0.1,
  linger: 2, // seconds of silence before the panel leaves the glass
  appear: 0.6,
  fade: 1.5,
}

export function createResonance() {
  const n = RESONANCE.samples
  return {
    field: new Float32Array(n),
    pressure: new Float32Array(n),
    rupture: new Uint8Array(n),
    head: 0,
    wait: 0,
    drops: 0,
    session: -1,
    quiet: Infinity, // seconds without sound
    shown: 0, // the panel's opacity
  }
}
export type Resonance = ReturnType<typeof createResonance>

// Sample the structure layer at a fixed interval, independent of frame rate. A new source or a
// structure reset clears the trace, so one song's history never runs into the next.
export function recordResonance(r: Resonance, s: Flight, delta: number) {
  const st = s.structure
  if (s.session !== r.session || st.drops < r.drops) {
    r.field.fill(0)
    r.pressure.fill(0)
    r.rupture.fill(0)
    r.session = s.session
    r.drops = st.drops
    r.wait = 0
  }
  const dt = Number.isFinite(delta) ? Math.min(Math.max(0, delta), 0.25) : 0
  r.quiet = s.meters.some(level => level > 0.03) ? 0 : r.quiet + dt
  r.shown = r.quiet < RESONANCE.linger ? Math.min(1, r.shown + dt / RESONANCE.appear) : Math.max(0, r.shown - dt / RESONANCE.fade)
  r.wait += dt
  while (r.wait >= RESONANCE.interval) {
    r.wait -= RESONANCE.interval
    r.head = (r.head + 1) % RESONANCE.samples
    r.field[r.head] = st.section
    r.pressure[r.head] = st.build
    r.rupture[r.head] = st.drops > r.drops ? 1 : 0
    r.drops = st.drops
  }
}

const cyan = '#7cfcff',
  gold = '#ffbd66'

// Drawn on the glass in the HUD's current transform; x, y is the top left of the trace.
export function drawResonance(
  c: CanvasRenderingContext2D,
  r: Resonance,
  x: number,
  y: number,
  w: number,
  h: number,
  text: number
) {
  if (!r.shown) return
  const n = RESONANCE.samples
  const at = (i: number) => (r.head + 1 + i) % n // i = 0 is the oldest sample
  const px = (i: number) => x + (i / (n - 1)) * w
  const py = (v: number) => y + h - 2 - Math.max(0, Math.min(1, v)) * (h - 4)
  const alpha = (value: number) => {
    c.globalAlpha = value * r.shown
  }
  c.save()
  // A faint dark backing keeps the traces legible over the bright tunnel.
  alpha(0.34)
  c.fillStyle = '#06112a'
  c.fillRect(x, y, w, h)
  alpha(0.84)
  c.lineWidth = 1
  c.strokeStyle = cyan
  const k = Math.min(w, h) * 0.16
  for (const [cx, cy, sx, sy] of [
    [x, y, 1, 1],
    [x + w, y, -1, 1],
    [x, y + h, 1, -1],
    [x + w, y + h, -1, -1],
  ]) {
    c.beginPath()
    c.moveTo(cx + sx * k, cy)
    c.lineTo(cx, cy)
    c.lineTo(cx, cy + sy * k)
    c.stroke()
  }
  alpha(0.25)
  c.setLineDash([2, 4])
  c.beginPath()
  c.moveTo(x, y + h * 0.5)
  c.lineTo(x + w, y + h * 0.5)
  c.stroke()
  c.setLineDash([])

  // FIELD: filled trace.
  c.beginPath()
  c.moveTo(px(0), py(0))
  for (let i = 0; i < n; i++) c.lineTo(px(i), py(r.field[at(i)]))
  c.lineTo(px(n - 1), py(0))
  c.closePath()
  alpha(0.2)
  c.fillStyle = cyan
  c.fill()
  // A thicker line over a dark outline keeps FIELD legible over the blue tunnel and bright nebulae.
  c.beginPath()
  for (let i = 0; i < n; i++) c.lineTo(px(i), py(r.field[at(i)]))
  alpha(0.7)
  c.strokeStyle = '#06112a'
  c.lineWidth = 3
  c.stroke()
  alpha(1)
  c.strokeStyle = cyan
  c.lineWidth = 1.6
  c.stroke()

  // PRESSURE: gold line.
  alpha(0.9)
  c.lineWidth = 1.2
  c.strokeStyle = gold
  c.beginPath()
  for (let i = 0; i < n; i++) c.lineTo(px(i), py(r.pressure[at(i)]))
  c.stroke()

  // RUPTURE: full-height white markers.
  c.strokeStyle = '#fff'
  c.lineWidth = 1.3
  for (let i = 0; i < n; i++) {
    if (!r.rupture[at(i)]) continue
    c.beginPath()
    c.moveTo(px(i), y)
    c.lineTo(px(i), y + h)
    c.stroke()
  }

  c.font = '600 ' + text + 'px monospace'
  c.textBaseline = 'alphabetic'
  c.textAlign = 'left'
  const tag = (value: string, tx: number, ty: number, color: string) => {
    alpha(0.9)
    c.strokeStyle = '#06112ab8'
    c.lineWidth = 2.4
    c.strokeText(value, tx, ty)
    c.fillStyle = color
    c.fillText(value, tx, ty)
  }
  tag('SUBSPACE RESONANCE', x, y - text * 0.6, cyan)
  // The names carry their trace's colour, so they need no key and fit the panel's width.
  c.font = '600 ' + text * 0.78 + 'px monospace'
  const legend = y + h + text * 1.15
  let lx = x
  for (const [name, color] of [
    ['FIELD', cyan],
    ['PRESSURE', gold],
    ['RUPTURE', '#fff'],
  ]) {
    tag(name, lx, legend, color)
    lx += c.measureText(name).width + text * 0.8
  }
  c.restore()
}

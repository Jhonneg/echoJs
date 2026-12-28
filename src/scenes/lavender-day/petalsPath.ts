// How the petals travel, in plain numbers: they leave the lavender at the lower right, stream left over the sea of clouds,
// swing back to the mountain, climb its ridge to the summit and curl off it into the sky. Three loose strands wind around each
// other on the way. In the sky the petals keep rising slowly through a curtain of silk, like the rays of an aurora.
// This file makes the tables the shaders read. `travel` repeats the shader's sums so that they can be tested.
const ASPECT = 16 / 9, TURN = 2 * Math.PI
export const SAMPLES = 1024, LONGEST = 14
/** How long each picture is exposed, in seconds. Petals are drawn out along the way they travel in this time. */
export const SHUTTER = .019
/** The last petals leave the field this long after the drop, and an early end slows those in flight over this time. */
export const LAST = 6.45, COAST = 1.1

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const ease = (x: number) => { const q = clamp(x); return q * q * (3 - 2 * q) }
const mix = (a: number, b: number, k: number) => a + (b - a) * k
export function interp(x: number, xs: ArrayLike<number>, ys: ArrayLike<number>) {
  const n = xs.length
  if (x <= xs[0]) return ys[0]
  if (x >= xs[n - 1]) return ys[n - 1]
  let a = 0, b = n - 1
  while (b - a > 1) { const m = (a + b) >> 1; if (xs[m] <= x) a = m; else b = m }
  return xs[b] === xs[a] ? ys[a] : mix(ys[a], ys[b], (x - xs[a]) / (xs[b] - xs[a]))
}
export function random(seed: number) {
  let a = seed >>> 0
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
const smooth = (y: number[], reach: number, soft: number, extend: boolean) => {
  const n = y.length, last = y[n - 1] - y[n - 2]; let sum = 0
  const k = Array.from({ length: 2 * reach + 1 }, (_, i) => { const w = Math.exp(-(((i - reach) / soft) ** 2)); sum += w; return w })
  const at = (i: number) => i < 0 ? extend ? 2 * y[0] - y[-i] : y[0] : i < n ? y[i] : extend ? y[n - 1] + last * (i - n + 1) : y[n - 1]
  return y.map((_, i) => k.reduce((total, w, j) => total + w * at(i + j - reach), 0) / sum)
}

// u, v, distance. First the river, up to the top of the curl; then the hem of the curtain.
const RIVER = [[1.02, .195, 3], [.88, .290, 4.4], [.71, .345, 7.2], [.53, .364, 13], [.35, .370, 24], [.215, .405, 38], [.165, .475, 52], [.215, .545, 66],
  [.340, .580, 80], [.470, .612, 88], [.595, .675, 94], [.692, .768, 97], [.756, .858, 100], [.797, .935, 106], [.778, .985, 130]]
const HEM = [[.710, .968, 190], [.632, .885, 214], [.545, .815, 215], [.445, .806, 215], [.345, .848, 215], [.245, .868, 215], [.150, .850, 215], [.050, .832, 215], [-.050, .850, 215], [-.13, .87, 215]]

function build() {
  const points = [...RIVER, ...HEM].map(([u, v, y]) => [u, v, Math.log(y)]), n = points.length
  const beyond = (a: number[], b: number[]) => a.map((x, k) => 2 * x - b[k])
  const all = [beyond(points[0], points[1]), ...points, beyond(points[n - 1], points[n - 2])], fine: number[][] = []
  for (let i = 1; i < n; i++) for (let j = 0; j < 60; j++) {
    const t = j / 60, [a, b, c, d] = all.slice(i - 1, i + 3)
    fine.push(b.map((_, k) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)))
  }
  fine.push(points[n - 1])
  const long = [0]
  for (let i = 1; i < fine.length; i++) long.push(long[i - 1] + Math.hypot((fine[i][0] - fine[i - 1][0]) * ASPECT, fine[i][1] - fine[i - 1][1]))
  // Half of the way along the course is the top of the curl.
  const top = long[(RIVER.length - 1) * 60], whole = long[long.length - 1], g = Array.from({ length: SAMPLES }, (_, i) => i / (SAMPLES - 1))
  const [u, v, far] = [0, 1, 2].map(k => { const column = fine.map(p => p[k]); return g.map(s => interp(s < .5 ? 2 * s * top : top + (2 * s - 1) * (whole - top), long, column)) })
  let turn = 0
  for (let i = 0; i < SAMPLES / 2; i++) if (u[i] < u[turn]) turn = i
  let foot = turn
  for (let i = turn; i < SAMPLES / 2; i++) if (Math.abs(u[i] - .42) < Math.abs(u[foot] - .42)) foot = i
  const TURNS = g[turn], FOOT = g[foot]
  // Which way the path runs, unwound so that a petal never spins round to catch up.
  const heading: number[] = []
  for (let i = 0; i < SAMPLES; i++) {
    const a = Math.max(0, i - 1), b = Math.min(SAMPLES - 1, i + 1); let q = Math.atan2(v[b] - v[a], (u[b] - u[a]) * ASPECT)
    if (i) q += TURN * Math.round((heading[i - 1] - q) / TURN)
    heading.push(q)
  }
  // Folds of uneven width and depth: some broad, some narrow, a few so shallow that they merge into their neighbour.
  const wide = [1.05, .62, 1.6, .8, 1.25, 2.1, .7, 1.1, 1.75, .6, 1.3, .9, 1.45], deep = [1.25, .75, 1.45, .35, 1.1, 1.5, .55, .95, 1.4, .30, 1.2, .8, 1.3, 1], sum = wide.reduce((a, b) => a + b)
  const at = [.47]; for (const w of wide) at.push(at[at.length - 1] + .56 * w / sum)
  const fold = smooth(g.map(s => interp(s, at, deep.map((_, i) => i * TURN))), 22, 9.5, true), depth = smooth(g.map(s => interp(s, at.map(x => x + .01), deep)), 22, 9.5, false)
  const spread = g.map(s => interp(s, [0, .10, TURNS * .8, TURNS, FOOT, .45, .53, .60, 1], [.076, .046, .027, .023, .019, .017, .026, .020, .008]))
  const width = g.map(s => interp(s, [0, .10, TURNS, FOOT, .46, .60], [.15, .125, .095, .070, .060, .050]))
  // Distance along the course against time since a petal left. Speeds are set as lengths on screen, so nothing rushes where the path is close.
  const screen = [0]; for (let i = 1; i < SAMPLES; i++) screen.push(screen[i - 1] + Math.hypot((u[i] - u[i - 1]) * ASPECT, v[i] - v[i - 1]))
  const ages = g.map(x => x * LONGEST), end = screen[SAMPLES - 1]
  const ride = (times: number[], places: number[]) => {
    const reached = places.map(p => interp(p, g, screen)), y = smooth(ages.map(a => interp(a, times, reached)), 18, 8, true).map((x, i) => x + Math.max(ages[i] - times[times.length - 1], 0) * .45)
    for (let i = 1, before = y[0], total = 0; i < SAMPLES; i++) { total += Math.max(y[i] - before, 1e-5); before = y[i]; y[i] = total }
    y[0] = 0
    return y.map(x => interp(x, screen, g) + Math.max(x - end, 0) * .4)
  }
  const gust = ride([0, .25, 1.7, 2.95, 3.95, 5.9], [0, .02, .29, .50, .72, 1]), steady = ride([0, .3, 2.1, 3.6, 5.0, 7.0], [0, .02, .275, .50, .70, 1])
  return { g, u, v, far, heading: smooth(heading, 36, 24, false), fold, depth, spread, width, ages, gust, steady, turn: TURNS }
}
export const COURSE = build()
/** The way a petal hangs from the cloth: point down, by the shortest turn from the way it arrives. */
const arriving = COURSE.heading[Math.round(.54 * (SAMPLES - 1))] - Math.PI / 2
export const HANG = -.20 + TURN * Math.round((arriving + .20) / TURN)

/** Three rows of four numbers for the shaders. */
export function courseTable() {
  const c = COURSE, data = new Float32Array(SAMPLES * 4 * 3)
  for (let i = 0; i < SAMPLES; i++) {
    data.set([c.u[i], c.v[i], c.far[i], c.heading[i]], i * 4)
    data.set([c.fold[i], c.depth[i], c.spread[i], c.width[i]], (SAMPLES + i) * 4)
    data.set([c.gust[i], c.steady[i], 0, 0], (2 * SAMPLES + i) * 4)
  }
  return data
}
const read = (row: number[], s: number) => { const x = clamp(s) * (SAMPLES - 1), i = Math.min(SAMPLES - 2, Math.floor(x)); return mix(row[i], row[i + 1], x - i) }

/** How far along the course the petals have come, `age` seconds after the drop. */
export const front = (age: number) => interp(age, [0, 1.5, 2.75, 3.75, 5.75], [0, .30, .50, .74, 1.12])
/** Where the far edge of the lavender lies on screen. */
export const fieldEdge = (u: number) => u * .093 + u * u * .060 + .2405

export function course(s: number, t: number) {
  const k = ease((s - .50) / .16), climb = Math.exp(-(((s - .44) / .07) ** 2))
  return [read(COURSE.u, s) + k * (.017 * Math.sin(34 * s - 1.1 * t) + .007 * Math.sin(83 * s + 1.7 * t)),
    read(COURSE.v, s) + (1 - k) * (1 - .6 * climb) * .009 * Math.sin(24 * s - 2.6 * t) + k * (.009 * Math.sin(23 * s - .9 * t + 1) + .005 * Math.sin(61 * s + 1.3 * t)), Math.exp(read(COURSE.far, s))]
}
export function silk(s: number, h: number, t: number) {
  const [u, v] = course(s, t), k = ease((s - .51) / .14), deep = read(COURSE.depth, s)
  const f = read(COURSE.fold, s) + .55 * Math.sin(.40 * t + 5 * s) + .20 * t + 2.9 * h ** 1.4 + .8 * h * Math.sin(6 * s + .2 * t)
  const lean = h ** 1.5 * (.075 + .030 * Math.sin(11 * s + .5 * t)) + .010 * Math.sin(3.4 * h + 16 * s - .7 * t) * ease(h * 2)
  return [u + k * (.021 * deep * (1 - .2 * h) * Math.sin(f) + lean), v - .012 - k * .014 * deep * Math.cos(f + .6) * (1 - .6 * h) + h * (.02 + .44 * ease((s - .50) / .17))]
}

export const STREAM = 0, WISP = 1, LOOSE = 2, SMALL = 3
/** Numbers per petal, in the order of the shader's attributes: rest, going, how, falling, luck, shape. */
export const STRIDE = 24
// The tall flowers close to the viewer, where many petals tear off in wisps: tip on screen and distance.
const HEADS = [[.952, .43, 2.1], [.886, .35, 2.2], [.818, .30, 2.45], [.752, .235, 2.6], [.694, .19, 2.75], [.922, .18, 1.98], [.853, .14, 2.05], [.786, .11, 2.25], [.634, .125, 2.9], [.572, .07, 3]]

/** How many of the first petals fly after a smaller drop, and how many of the first hover during a build. */
export const FEW = 320
export const hovering = (count: number) => FEW + Math.round((count - FEW) * .055)
/** Petals come in this order: those of a smaller drop, those that hover, the burst, the stream. */
export function createPetals(count: number, seed = 71) {
  const r = random(seed), data = new Float32Array(count * STRIDE)
  const normal = () => clamp(Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(TURN * r()), -2.6, 2.6)
  // From the flowers at the centre and on the right, evenly over the picture rather than over the ground.
  const flower = () => {
    let u = 0
    do u = .28 + .74 * r()
    while (r() > ease((u - .26) / .40) * (1 - .50 * Math.exp(-(((u - .74) / .13) ** 2))))
    const edge = fieldEdge(u), v = mix(-.03, edge - .025, r())
    return [u, v, .87 * ASPECT / (edge + .0454 - v)]
  }
  const wisps = [...HEADS, ...Array.from({ length: 16 }, flower)].map(at => ({ at, own: r() }))
  const loose = hovering(count), burst = loose + Math.round(count * .335), g = COURSE.g, half = Math.floor(COURSE.turn * .9 * SAMPLES), us = COURSE.u.slice(0, half).map(x => -x)
  for (let i = 0; i < count; i++) {
    const kind = i < FEW ? SMALL : i < loose ? LOOSE : i >= burst && r() < .115 ? WISP : STREAM, early = i < burst, wisp = wisps[Math.floor(r() * wisps.length)]
    const [u, v, y] = kind === WISP ? wisp.at : kind === SMALL ? [flower(), flower(), flower()].reduce((a, b) => b[1] > a[1] ? b : a) : flower(), own = kind === WISP ? wisp.own : r(), e = r()
    const leave = kind === LOOSE ? .01 + .28 * e : early ? .02 + 1.7 * e ** 1.25 : 1.2 + (LAST - 1.2) * e, late = ease((leave - .5) / 1.3)
    const pace = early ? .82 + .30 * r() : .86 + .26 * r(), lift = early ? .75 + .45 * r() : kind === WISP ? 1.5 + .8 * r() : .85 + .55 * r()
    // None arrives so high that it would start over before it can fade.
    // Where it ends up: on strands of the curtain, crowded at the hem and sparse above. The last to leave stay near the summit.
    let a = r() ** (leave > 4 ? 1 : .84); a = .492 + .508 * a * (1 - .18 * ease((leave - 3.6) / 2.4))
    const strand = Math.round(a / .0032) * .0032; if (r() < .86) a = strand + (a - strand) * .10
    const high = .76 * r(), arrive = leave + interp(a, late > .5 ? COURSE.steady : COURSE.gust, COURSE.ages) / pace
    const join = interp(-(u - .10 - .20 * own), us, g), far = r() < .5
    // The way down: the cloth frays from the top and the ends, and lets its petals go in that order.
    // Three in four fade with the silk around them. If they all came down it would look like rain and flicker.
    const falls = r() < .24, wait = clamp(2.5 * (.32 * ease(1 - high) + .12 * Math.min((1.02 - a) / .14, 1) + .56 * r()) - .1, 0, 3) * (far ? .55 : 1), gone = Math.min(wait + (falls ? far ? 9 : 2 + 1.4 * r() : .95), 4.5 + 1.2 * r())
    data.set([u, v, y, own, leave, a, high, pace, join, lift, late, kind, wait, far ? .15 + .09 * r() : .08 + .07 * r(), gone, 5 + 27 * r() ** .8,
      r(), r(), r(), arrive, normal(), normal(), normal(), Math.floor(r() * 6) + .999 * r()], i * STRIDE)
  }
  return data
}

/** A smaller drop: a few petals drift a short way with the gust and land. */
export function drift(data: ArrayLike<number>, i: number, gust: number) {
  const [u0, v0, y0, own, , , , , , , , , , , , , r0, r1, r2] = Array.from({ length: STRIDE }, (_, k) => data[i * STRIDE + k])
  const age = gust - .9 * r0 * r0, lasts = 2.8 + 1.6 * r1, x = clamp(age / lasts), go = 1 - (1 - x) ** 1.7, up = Math.sin(Math.PI * go), small = 3 / (y0 + 2.2)
  return [u0 - (.24 + .42 * r2) * small * go + .012 * small * Math.sin(4 * age + 6 * own) * up, v0 + (.13 + .21 * own) * small * up - .012 * go, y0 * .85, gust < 0 ? 0 : ease(age / .35) * (1 - ease((age - lasts + .7) / .7))]
}
/** How high in the curtain a petal is, `since` seconds after it got there, and how much of it shows. It rises from the hem, fades out and starts over. */
export function rising(high: number, luck: number, since: number) {
  const p = (high + since / (9 + 8 * luck)) % 1
  return [.52 * p ** 1.5, 1 + (ease(p / .10) * (1 - ease((p - .78) / .22)) - 1) * ease(since / 2)]
}
const softplus = (x: number) => x > 30 ? x : Math.log(1 + Math.exp(x))
/** Where a petal is on screen: u, v, distance and how much of its full size it has. Mirrors `travel` in petalsShaders.ts. */
export function travel(data: ArrayLike<number>, i: number, dropped: number, falling: number, hover: number, t: number) {
  const [u0, v0, y0, own, leave, a, high, pace, join, lift, late, kind, wait, drop, gone, land, r0, r1, r2, arrive, g0, g1, g2] = Array.from({ length: STRIDE }, (_, k) => data[i * STRIDE + k])
  const loose = kind === LOOSE, ended = falling >= 0 && dropped >= 0
  // Where it was when the curtain was let go decides how it falls: from the cloth in its turn, or out of the air almost at once.
  const since = ended ? dropped - falling : 1e3, home = ease((since - arrive + .3) / .3), begin = mix(.7 * r2, wait, home), q = ended ? Math.max(falling - begin, 0) : 0
  const age0 = dropped < 0 || since < leave ? 0 : Math.max(dropped - leave, 0), stop = Math.max(age0 - q, 0), age = stop + COAST * (1 - Math.exp(-(age0 - stop) / COAST))
  const w = ease(age / lift), free = loose ? ease((hover * 1.3 - r0) / .3) : 0
  const rise = (free * (.05 + .30 * r1) * interp(y0, [2, 5, 14], [.55, 1, 1.9]) + .045 * free * Math.sin(1.1 * t + 6 * own)) / y0 * ASPECT, sway = free * .10 * Math.sin(.75 * t + 6 * r2) / y0
  const x = age * pace, ride0 = mix(read(COURSE.gust, x / LONGEST), read(COURSE.steady, x / LONGEST), late), ride = ride0 + join * Math.exp(-ride0 / .25)
  const d = Math.max(a - .016 * softplus((a - ride) / .016), 0), hemmed = ease((d - .49) / .10), since0 = Math.max(age - (arrive - leave), 0), [height, seen] = rising(high, r1, since0), hi = height * ease((d - .50) / Math.max(Math.min(a - .485, .12), .05))
  const [cu, cv, cy] = course(d, t), [hu, hv] = silk(d, hi, t)
  const spread = read(COURSE.spread, d) * (1 + .55 * (1 - late) * (1 - hemmed)), tw = 11 * d + r0 * TURN + .9 * t, rad = Math.abs(g0)
  // The three strands, and each petal's own flutter.
  const braid = Math.floor(own * 3) * TURN / 3 + 17 * d - 1.1 * t, apart = 2.1 * spread * Math.sin(braid) * (1 - hemmed) * ease(d / .12), way = read(COURSE.heading, d), flutter = .0075 * ease(w) * Math.sin((2.2 + 1.6 * r1) * age + TURN * r2)
  const pu = mix(cu, hu, hemmed) - (apart + flutter) * Math.sin(way) / ASPECT + spread * (rad * Math.cos(tw) * .75 + .25 * g1), pv = mix(cv, hv, hemmed) + (apart + flutter) * Math.cos(way) + spread * (1 - .35 * Math.exp(-(((d - .18) / .09) ** 2))) * (rad * Math.sin(tw) * .9 + .35 * g2)
  const wob = Math.sin(w * Math.PI) * w, scatter = (kind === WISP ? .0035 + .0125 * w : .016) * ease(w * 3) * (1 - ease((d - .05) / .17))
  let u = mix(u0 + sway, pu, w ** 1.25) + wob * .022 * Math.sin(7 * w + TURN * own) + scatter * g1, v = mix(v0 + rise, pv, w ** 1.15) + wob * (.030 + .035 * own) + scatter * 1.3 * g2
  let y = Math.exp(mix(Math.log(y0 * .96), Math.log(cy * (1 - .02 * r1)), w ** 1.5))
  if (q > 0) {
    const near = ease(q / 1.3), s0 = r2 * 7.3 % 1, s1 = r1 * 5.7 % 1, s2 = r0 * 9.1 % 1
    u += near * (.012 + .018 * s0) * Math.sin((1.3 + .9 * s1) * q + 6.3 * s2) * Math.min(q, 1) - .012 * q * near
    const bed = fieldEdge(u) - 1.42 * ASPECT * (1 / land - 1 / 38) + .40 * ASPECT / land, sunk = v - drop * (q - .9 * (1 - Math.exp(-q / .9)))
    v = mix(v, bed + .012 * softplus((sunk - bed) / .012), ease(q * 2)); y = Math.exp(mix(Math.log(y), Math.log(land), near))
  }
  const shown = Math.max(loose ? free : 0, ease(age / .45)) * seen * (ended ? ease((gone - falling) / .8) : 1)
  return [u, v, y, shown]
}

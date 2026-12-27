// Counts flashes the way WCAG 2.3.1 defines them. A general flash is a pair of opposing changes in
// relative luminance of at least 10% of full white, where the darker side is below 0.80. A red
// flash is the same for saturated red. More than three in any second, over more than a quarter of
// any 10° of the view at once, is unsafe. Small blocks are averaged first, so single raindrops
// don't count.
const linear = Float64Array.from({ length: 256 }, (_, v) => { const c = v / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4 })

interface Track { turns: Uint8Array, ring: Uint8Array, low: Float32Array, high: Float32Array, way: Int8Array, redLow: Uint8Array, redHigh: Uint8Array }
export interface FlashReport { frames: number, meanLuminance: number, mostFlashes: number, worstShare: number, worstShareOfPage: number, everOver: number, worstAt: number | null, worstPlace: [number, number] | null, wcagPixelsShare: number }

/** `field` is the 10° view as a share of the picture: 341 × 256 of a 1024 × 768 page. */
export function createFlashMeter(width: number, height: number, block: number, fps: number, field: [number, number] = [341 / 1024, 256 / 768], tight: [number, number] = [341 / 1600, 256 / 900]) {
  const across = Math.floor(width / block), down = Math.floor(height / block), size = across * down
  const track = (): Track => ({ turns: new Uint8Array(size), ring: new Uint8Array(size * fps), low: new Float32Array(size).fill(NaN), high: new Float32Array(size), way: new Int8Array(size), redLow: new Uint8Array(size), redHigh: new Uint8Array(size) })
  const all = { general: track(), red: track() }, sums = new Float64Array((across + 1) * (down + 1))
  const report = (): FlashReport => ({ frames: 0, meanLuminance: 0, mostFlashes: 0, worstShare: 0, worstShareOfPage: 0, everOver: 0, worstAt: null, worstPlace: null, wcagPixelsShare: 0 })
  const reports = { general: report(), red: report() }, ever = { general: new Uint8Array(size), red: new Uint8Array(size) }
  let frame = 0

  // Follow one block's value between its turning points. Returns 1 when a large enough swing ends.
  function turned(t: Track, i: number, value: number, step: number, dark: number, red: number) {
    if (Number.isNaN(t.low[i])) { t.low[i] = t.high[i] = value; t.redLow[i] = t.redHigh[i] = red; return 0 }
    const way = t.way[i]
    if (way >= 0 && value > t.high[i]) { t.high[i] = value; t.redHigh[i] = red }
    if (way <= 0 && value < t.low[i]) { t.low[i] = value; t.redLow[i] = red }
    const rose = way <= 0 && value - t.low[i] >= step && t.low[i] < dark, fell = way >= 0 && t.high[i] - value >= step && value < dark
    if (!rose && !fell) return 0
    const counts = red || (rose ? t.redLow[i] : t.redHigh[i])
    t.way[i] = rose ? 1 : -1
    if (rose) { t.high[i] = value; t.redHigh[i] = red } else { t.low[i] = value; t.redLow[i] = red }
    return counts ? 1 : 0
  }
  function widest(over: Uint8Array | Uint8ClampedArray, share: [number, number]) {
    const w = Math.max(1, Math.round(across * share[0])), h = Math.max(1, Math.round(down * share[1])), row = across + 1
    let best = 0, place: [number, number] = [0, 0]
    for (let y = 0; y < down; y++) for (let x = 0, line = 0; x < across; x++) { line += over[y * across + x]; sums[(y + 1) * row + x + 1] = sums[y * row + x + 1] + line }
    for (let y = h; y <= down; y++) for (let x = w; x <= across; x++) {
      const n = sums[y * row + x] - sums[(y - h) * row + x] - sums[y * row + x - w] + sums[(y - h) * row + x - w]
      if (n > best) { best = n; place = [(x - w / 2) / across, (y - h / 2) / down] }
    }
    return { share: best / (w * h), place }
  }
  const over = new Uint8Array(size)
  return {
    across, down,
    /** One picture, as screen pixels (RGBA, 0–255). */
    add(pixels: Uint8ClampedArray, stride = width) {
      const slot = frame % fps * size, n = 1 / (block * block)
      let anyGeneral = 0, anyRed = 0, light = 0
      for (let y = 0; y < down; y++) for (let x = 0; x < across; x++) {
        let r = 0, g = 0, b = 0
        for (let v = 0; v < block; v++) for (let u = 0, p = ((y * block + v) * stride + x * block) * 4; u < block; u++, p += 4) { r += linear[pixels[p]]; g += linear[pixels[p + 1]]; b += linear[pixels[p + 2]] }
        r *= n; g *= n; b *= n
        const i = y * across + x, G = all.general, R = all.red
        const luminance = .2126 * r + .7152 * g + .0722 * b, a = turned(G, i, luminance, .1, .8, 1)
        light += luminance
        G.turns[i] += a - G.ring[slot + i]; G.ring[slot + i] = a; if (G.turns[i] > anyGeneral) anyGeneral = G.turns[i]
        const c = turned(R, i, Math.max(0, r - g - b) * 320, 20, Infinity, r > .8 * (r + g + b) && r > 0 ? 1 : 0)
        R.turns[i] += c - R.ring[slot + i]; R.ring[slot + i] = c; if (R.turns[i] > anyRed) anyRed = R.turns[i]
      }
      for (const [name, most] of [['general', anyGeneral], ['red', anyRed]] as const) {
        const out = reports[name]; out.frames = frame + 1; out.meanLuminance += (light / size - out.meanLuminance) / (frame + 1); out.mostFlashes = Math.max(out.mostFlashes, most / 2)
        if (most <= 6) continue // three flashes are six swings
        let total = 0
        for (let i = 0; i < size; i++) { over[i] = all[name].turns[i] > 6 ? 1 : 0; total += over[i]; ever[name][i] |= over[i] }
        const { share, place } = widest(over, field)
        if (share > out.worstShare) { out.worstShare = share; out.worstAt = frame / fps; out.worstPlace = place }
        out.worstShareOfPage = Math.max(out.worstShareOfPage, total / size); out.wcagPixelsShare = Math.max(out.wcagPixelsShare, widest(over, tight).share)
        out.everOver = ever[name].reduce((a, v) => a + v, 0) / size
      }
      frame++
    },
    get reports() { return reports },
  }
}

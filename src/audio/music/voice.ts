// VC01 · development-only voice estimate from the existing dB spectrum.
// A heuristic "probably a singing voice" score, not source separation. Instruments with
// vibrato, syllable-like rhythm or formant-like timbre can be confused with voice.
export const VOICE_SETTINGS = {
  minHz: 80, maxHz: 1000, stepsPerOctave: 48, vocalLowHz: 250, maxHarmonicHz: 5000, maxHarmonics: 16, harmonicWeight: .84,
  valleyHz: 70, peakCapDb: 30, frameRangeDb: 70, silenceDb: -100,
  clarityDb: [4.5, 10] as const,
  levelRangeDb: 30, peakFallDbPerSecond: 4, melodyAttack: .015, melodyRelease: .06,
  rhythmSeconds: 1.5, rhythmCoverage: .4, rhythmGate: .2, maxSpacing: 1 / 30, syllableHz: [3, 10] as const, modulationHz: [.5, 16] as const, modulationStep: .5,
  syllableRatio: [.35, .75] as const, depthDb: [1.5, 4.5] as const,
  movementSeconds: .3, jumpCents: 80, movementCents: [10, 35] as const, voicedGate: .5,
  vowelMaxHz: 4000, vowelHarmonics: 40, formantProminenceDb: 6, voiceShare: [.05, .3] as const, cueSmoothing: .15,
  stereoFloorDb: -40, binFloorDb: -140, weights: { syllable: .35, vowel: .2, movement: .25, centre: .2 },
  voiceAttack: .12, voiceRelease: .3, clarityHold: .3, gapSeconds: .25, historyCapacity: 512,
} as const

export function createVoiceView() {
  return { melody: 0, voice: 0, pitchHz: 0, pitchConfidence: 0, clarity: 0, syllable: 0, vowel: 0,
    movement: 0, centre: 0, stereo: false, leadDb: VOICE_SETTINGS.silenceDb as number,
    debug: { clarityDb: 0, syllableRatio: 0, depthDb: 0, centsStd: 0, formantPeaks: 0, voiceShare: 0, sideDb: VOICE_SETTINGS.silenceDb as number } }
}
export type VoiceView = ReturnType<typeof createVoiceView>
export interface StereoSpectra { mid: Float32Array; side: Float32Array }

const clamp01 = (x: number) => Math.max(0, Math.min(1, x))
const smoothstep = (range: readonly [number, number], x: number) => { const t = clamp01((x - range[0]) / (range[1] - range[0])); return t * t * (3 - 2 * t) }
const follow = (value: number, target: number, dt: number, rise: number, fall: number) => value + (target - value) * -Math.expm1(-dt / (target > value ? rise : fall))
const level = (db: number) => Number.isFinite(db) ? Math.max(db, -160) : -160

// Fixed-capacity time series; oldest samples drop first.
function series(capacity: number) {
  const time = new Float64Array(capacity), value = new Float64Array(capacity)
  let start = 0, count = 0
  return {
    get count() { return count },
    time: (i: number) => time[(start + i) % capacity], value: (i: number) => value[(start + i) % capacity],
    push(t: number, v: number) { if (count === capacity) { start = (start + 1) % capacity; count-- } const at = (start + count) % capacity; time[at] = t; value[at] = v; count++ },
    prune(before: number) { while (count && time[start] < before) { start = (start + 1) % capacity; count-- } },
    clear() { start = count = 0 },
  }
}

export function createVoiceDetector() {
  const S = VOICE_SETTINGS
  const view = createVoiceView()
  const candidates = Math.floor(Math.log2(S.maxHz / S.minHz) * S.stepsPerOctave) + 1
  const salience = new Float64Array(candidates)
  const rhythm = series(S.historyCapacity), pitch = series(S.historyCapacity)
  const frequencies = Array.from({ length: Math.round((S.modulationHz[1] - S.modulationHz[0]) / S.modulationStep) + 1 }, (_, i) => S.modulationHz[0] + i * S.modulationStep)
  let size = 0, whitened = new Float64Array(0), prefix = new Float64Array(1)
  const envelope = new Float64Array(VOICE_SETTINGS.vowelHarmonics)
  let previous: number | null = null, peakDb: number = S.silenceDb, heldClarity = 0

  function reset() {
    Object.assign(view, createVoiceView())
    rhythm.clear(); pitch.clear(); previous = null; peakDb = S.silenceDb; heldClarity = 0
  }

  // Spectral peakiness: how far each bin stands above the higher of its two nearest valleys (within
  // ~70 Hz each side), capped, ignoring bins far below the frame peak. Valleys rather than a local mean,
  // so closely spaced harmonics of a low voice are not averaged into each other.
  function whiten(bins: Float32Array, binHz: number) {
    if (size !== bins.length) { size = bins.length; whitened = new Float64Array(size); prefix = new Float64Array(size + 1) }
    let top = -160
    for (let k = 0; k < size; k++) { const v = level(bins[k]); prefix[k + 1] = v; if (v > top) top = v }
    const reach = Math.max(2, Math.round(S.valleyHz / binHz))
    for (let k = 0; k < size; k++) {
      const v = prefix[k + 1]
      if (v < top - S.frameRangeDb) { whitened[k] = 0; continue }
      let left = v, right = v
      for (let j = Math.max(0, k - reach); j < k; j++) left = Math.min(left, prefix[j + 1])
      for (let j = k + 1; j <= Math.min(size - 1, k + reach); j++) right = Math.min(right, prefix[j + 1])
      whitened[k] = Math.min(S.peakCapDb, Math.max(0, v - Math.max(left, right)))
    }
    return top
  }
  const at = (array: ArrayLike<number>, position: number) => {
    const k = Math.floor(position), f = position - k
    if (k < 0 || k + 1 >= array.length) return 0
    return array[k] * (1 - f) + array[k + 1] * f
  }
  // Raw level near a harmonic: the louder of the two neighbouring bins.
  const near = (bins: Float32Array, position: number) => {
    const k = Math.round(position)
    return k < 1 || k + 1 >= bins.length ? -160 : Math.max(level(bins[k - 1]), level(bins[k]), level(bins[k + 1]))
  }
  // Harmonics searched in the vocal band (250 Hz–5 kHz), where voices carry their energy and 808s and bass mostly do not.
  // Low voices are still found through their upper harmonics (harmonic summation does not need the fundamental).
  const firstHarmonic = (f0: number) => Math.max(1, Math.ceil(S.vocalLowHz / f0))
  const harmonicCount = (f0: number, limit: number) => Math.max(1, Math.min(S.maxHarmonics, Math.floor(limit / f0) - firstHarmonic(f0) + 1))

  function decay(dt: number) {
    for (const key of ['melody', 'voice', 'syllable', 'vowel', 'movement', 'centre', 'clarity'] as const) view[key] = follow(view[key], 0, dt, 1, S.voiceRelease)
    view.pitchHz = view.pitchConfidence = 0
  }

  function update(bins: Float32Array, sampleRate: number, fftSize: number, seconds: number, active = true, stereo?: StereoSpectra) {
    if (!active || !Number.isFinite(seconds) || bins.length !== fftSize / 2) { if (previous !== null || view.voice > 0) reset(); return view }
    if (previous !== null && (seconds <= previous || seconds - previous > S.gapSeconds)) reset()
    const dt = previous === null ? 0 : seconds - previous
    previous = seconds
    const binHz = sampleRate / fftSize
    const top = whiten(bins, binHz)
    if (top < S.silenceDb) {
      decay(dt); peakDb = Math.max(S.silenceDb, peakDb - S.peakFallDbPerSecond * dt)
      rhythm.prune(seconds - S.rhythmSeconds); pitch.prune(seconds - S.movementSeconds)
      view.leadDb = S.silenceDb; return view
    }

    // 1 · Pitch salience: weighted harmonic summation over a log f0 grid.
    let best = 0
    for (let c = 0; c < candidates; c++) {
      const f0 = S.minHz * 2 ** (c / S.stepsPerOctave), first = firstHarmonic(f0), count = harmonicCount(f0, S.maxHarmonicHz)
      let sum = 0, weight = 1
      for (let h = first; h < first + count; h++) { sum += weight * at(whitened, h * f0 / binHz); weight *= S.harmonicWeight }
      salience[c] = sum
      if (sum > salience[best]) best = c
    }
    let offset = 0
    if (best > 0 && best < candidates - 1) {
      const a = salience[best - 1], b = salience[best], c = salience[best + 1], d = a - 2 * b + c
      if (d < 0) offset = Math.max(-.5, Math.min(.5, .5 * (a - c) / d))
    }
    const f0 = S.minHz * 2 ** ((best + offset) / S.stepsPerOctave)
    const first = firstHarmonic(f0), count = harmonicCount(f0, S.maxHarmonicHz), end = first + count
    const norm = (1 - S.harmonicWeight ** count) / (1 - S.harmonicWeight)
    view.debug.clarityDb = salience[best] / norm
    const clarity = smoothstep(S.clarityDb, view.debug.clarityDb)
    view.clarity = clarity
    view.pitchConfidence = clarity
    view.pitchHz = clarity >= S.voicedGate ? f0 : 0

    // Lead harmonic level and the melody envelope.
    let power = 0
    for (let h = first; h < end; h++) power += 10 ** (near(bins, h * f0 / binHz) / 10)
    const leadDb = power > 0 ? 10 * Math.log10(power) : -160
    peakDb = Math.max(leadDb, peakDb - S.peakFallDbPerSecond * dt, S.silenceDb)
    const floorDb = peakDb - S.levelRangeDb
    view.leadDb = leadDb
    view.melody = follow(view.melody, clamp01((leadDb - floorDb) / S.levelRangeDb) * clarity, dt, S.melodyAttack, S.melodyRelease)

    // 2 · Syllable rhythm: modulation of the vocal-band lead level at 3–8 Hz versus 0.5–16 Hz.
    // Rests are not syllables: frames without a harmonic lead are left out and the timestamped DFT spans
    // the gaps. The gate is lower than the pitch gate so rap under a busy beat still counts.
    if (clarity >= S.rhythmGate) rhythm.push(seconds, Math.max(leadDb, floorDb))
    rhythm.prune(seconds - S.rhythmSeconds)
    view.debug.syllableRatio = view.debug.depthDb = 0
    const spacing = (i: number) => Math.min(S.maxSpacing, i ? rhythm.time(i) - rhythm.time(i - 1) : rhythm.count > 1 ? rhythm.time(1) - rhythm.time(0) : 0)
    let covered = 0
    for (let i = 0; i < rhythm.count; i++) covered += spacing(i)
    if (rhythm.count >= 8 && covered >= S.rhythmSeconds * S.rhythmCoverage) {
      const t0 = seconds - S.rhythmSeconds
      let mean = 0, variance = 0, inBand = 0, total = 0
      for (let i = 0; i < rhythm.count; i++) mean += spacing(i) * rhythm.value(i)
      mean /= covered
      for (let i = 0; i < rhythm.count; i++) variance += spacing(i) * (rhythm.value(i) - mean) ** 2
      view.debug.depthDb = Math.sqrt(variance / covered)
      for (const frequency of frequencies) {
        let re = 0, im = 0
        for (let i = 0; i < rhythm.count; i++) {
          const t = rhythm.time(i), w = spacing(i) * (.5 - .5 * Math.cos(2 * Math.PI * (t - t0) / S.rhythmSeconds))
          const x = (rhythm.value(i) - mean) * w, phase = 2 * Math.PI * frequency * t
          re += x * Math.cos(phase); im -= x * Math.sin(phase)
        }
        const p = re * re + im * im
        total += p
        if (frequency >= S.syllableHz[0] && frequency <= S.syllableHz[1]) inBand += p
      }
      view.debug.syllableRatio = total > 0 ? inBand / total : 0
    }
    const syllable = smoothstep(S.syllableRatio, view.debug.syllableRatio) * smoothstep(S.depthDb, view.debug.depthDb)

    // 4 · Pitch movement: within-note cents spread over ~300 ms, ignoring note jumps.
    if (clarity >= S.voicedGate) pitch.push(seconds, 1200 * Math.log2(f0 / 440))
    pitch.prune(seconds - S.movementSeconds)
    let squares = 0, degrees = 0, from = 0
    for (let i = 1; i <= pitch.count; i++) {
      const split = i === pitch.count || Math.abs(pitch.value(i) - pitch.value(i - 1)) > S.jumpCents || pitch.time(i) - pitch.time(i - 1) > .05
      if (!split) continue
      const n = i - from
      if (n >= 3) {
        let mean = 0
        for (let j = from; j < i; j++) mean += pitch.value(j)
        mean /= n
        for (let j = from; j < i; j++) squares += (pitch.value(j) - mean) ** 2
        degrees += n - 1
      }
      from = i
    }
    view.debug.centsStd = degrees >= 5 ? Math.sqrt(squares / degrees) : 0
    const movement = smoothstep(S.movementCents, view.debug.centsStd)

    // 3 · Vowel shape: formants make 1–3 broad peaks along the harmonic amplitudes (a saw has none,
    // dense mixes have many), plus the 1–4 kHz share. Bounded: a busy spectrum cannot saturate it.
    const vowelEnd = Math.min(first + S.vowelHarmonics, Math.floor(S.vowelMaxHz / f0) + 1)
    let share = 0, all = 0, present = 0
    for (let h = first; h < vowelEnd; h++) {
      const position = h * f0 / binHz
      envelope[h - first] = near(bins, position)
      if (at(whitened, position) > 3) present++
      const p = 10 ** (envelope[h - first] / 10)
      all += p
      if (h * f0 >= 1000) share += p
    }
    const span = vowelEnd - first
    let peaks = 0
    for (let i = 1; i < span - 1; i++) {
      const db = envelope[i]
      if (db < envelope[i - 1] || db < envelope[i + 1]) continue
      let left = db, right = db
      for (let j = Math.max(0, i - 3); j < i; j++) left = Math.min(left, envelope[j])
      for (let j = i + 1; j <= Math.min(span - 1, i + 3); j++) right = Math.min(right, envelope[j])
      if (db - left >= S.formantProminenceDb && db - right >= S.formantProminenceDb) peaks++
    }
    view.debug.formantPeaks = peaks
    view.debug.voiceShare = all > 0 ? share / all : 0
    const shape = present < 4 || peaks === 0 ? 0 : peaks <= 3 ? 1 : peaks === 4 ? .5 : 0
    const vowelTarget = clarity * (.7 * shape + .3 * smoothstep(S.voiceShare, view.debug.voiceShare))

    // 5 · Centre panning (when mid/side spectra are available and the source is stereo).
    let centreTarget = 0, isStereo = false
    if (stereo && stereo.mid.length === bins.length && stereo.side.length === bins.length) {
      let mid = 0, side = 0, midAll = 0, sideAll = 0
      // Bins at the analyser floor (exact silence is -Infinity) carry no energy, so a mono source reads side = 0.
      const power = (db: number) => db > S.binFloorDb ? 10 ** (db / 10) : 0
      for (let k = 1; k < bins.length; k++) { midAll += power(stereo.mid[k]); sideAll += power(stereo.side[k]) }
      view.debug.sideDb = midAll > 0 && sideAll > 0 ? 10 * Math.log10(sideAll / midAll) : S.silenceDb
      isStereo = view.debug.sideDb > S.stereoFloorDb
      for (let h = first; h < end; h++) { const k = h * f0 / binHz; mid += 10 ** (near(stereo.mid, k) / 10); side += 10 ** (near(stereo.side, k) / 10) }
      centreTarget = mid > 0 ? clamp01(1 - Math.sqrt(side / mid)) : 0
    }
    view.stereo = isStereo
    view.syllable = syllable
    view.movement = movement
    view.vowel = follow(view.vowel, vowelTarget, dt, S.cueSmoothing, S.cueSmoothing)
    view.centre = isStereo ? follow(view.centre, centreTarget, dt, S.cueSmoothing, S.cueSmoothing) : 0

    const W = S.weights
    const weight = W.syllable + W.vowel + W.movement + (isStereo ? W.centre : 0)
    const score = (W.syllable * view.syllable + W.vowel * view.vowel + W.movement * view.movement + (isStereo ? W.centre * view.centre : 0)) / weight
    // A voice is a phrase-level state: hold clarity across the consonant gaps between syllables.
    heldClarity = Math.max(clarity, heldClarity * Math.exp(-dt / S.clarityHold))
    view.voice = follow(view.voice, score * heldClarity, dt, S.voiceAttack, S.voiceRelease)
    return view
  }
  return { view, update, reset }
}

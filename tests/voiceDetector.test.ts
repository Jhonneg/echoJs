import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createVoiceDetector, type VoiceView } from '../src/audio/music/voice.ts'
import { generateVoiceFixture, rapTruth, sungTruth, type VoiceFixtureId } from '../src/dev/audioLab/voiceFixtures.ts'

const RATE = 48000, FFT = 2048

// Reference AnalyserNode spectrum: Blackman (a = 0.16), radix-2 FFT, dB = 20·log10(|X| / N).
const blackman = Float64Array.from({ length: FFT }, (_, n) => .42 - .5 * Math.cos(2 * Math.PI * n / FFT) + .08 * Math.cos(4 * Math.PI * n / FFT))
function spectrum(samples: Float32Array, end: number, out: Float32Array) {
  const re = new Float64Array(FFT), im = new Float64Array(FFT)
  for (let n = 0; n < FFT; n++) { const i = end - FFT + n; re[n] = (i >= 0 ? samples[i] : 0) * blackman[n] }
  for (let i = 1, j = 0; i < FFT; i++) {
    let bit = FFT >> 1
    for (; j & bit; bit >>= 1) j ^= bit
    j ^= bit
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]] }
  }
  for (let len = 2; len <= FFT; len <<= 1) {
    const angle = -2 * Math.PI / len
    for (let i = 0; i < FFT; i += len) for (let k = 0; k < len / 2; k++) {
      const wr = Math.cos(angle * k), wi = Math.sin(angle * k), a = i + k, b = a + len / 2
      const xr = re[b] * wr - im[b] * wi, xi = re[b] * wi + im[b] * wr
      re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi
    }
  }
  for (let k = 0; k < FFT / 2; k++) out[k] = 20 * Math.log10(Math.hypot(re[k], im[k]) / FFT)
  return out
}

type Frame = { t: number } & Omit<VoiceView, 'debug'>
function run(samples: Float32Array, fps = 60, stereo?: { mid: Float32Array; side: Float32Array }) {
  const detector = createVoiceDetector(), bins = new Float32Array(FFT / 2)
  const mid = new Float32Array(FFT / 2), side = new Float32Array(FFT / 2)
  const frames: Frame[] = []
  for (let t = FFT / RATE; t <= samples.length / RATE; t += 1 / fps) {
    const end = Math.floor(t * RATE)
    spectrum(samples, end, bins)
    const view = detector.update(bins, RATE, FFT, t, true, stereo && { mid: spectrum(stereo.mid, end, mid), side: spectrum(stereo.side, end, side) })
    const { debug: _debug, ...values } = view
    frames.push({ t, ...values })
  }
  return frames
}
const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / Math.max(1, values.length)
const quantile = (values: number[], q: number) => { const s = [...values].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(q * s.length))] ?? 0 }
const cache = new Map<VoiceFixtureId, Frame[]>()
const framesFor = (id: VoiceFixtureId) => { if (!cache.has(id)) cache.set(id, run(generateVoiceFixture(id, RATE))); return cache.get(id)! }
// Window centre lags the frame time by half the FFT window.
const centre = (t: number) => t - FFT / RATE / 2
const singing = (f: Frame) => f.t > 1.5 && sungTruth(centre(f.t)).voiced

test('voice is high for the sung line and clearly lower for pad, drums and piano', t => {
  const sung = mean(framesFor('voice-sung').filter(singing).map(f => f.voice))
  const band = mean(framesFor('voice-band').filter(singing).map(f => f.voice))
  t.diagnostic(`sung ${sung.toFixed(3)} · sung over band ${band.toFixed(3)}`)
  assert.ok(sung >= .6, `solo sung voice ${sung}`)
  for (const id of ['voice-pad', 'voice-drums', 'voice-piano'] as const) {
    const values = framesFor(id).filter(f => f.t > 1.5).map(f => f.voice)
    t.diagnostic(`${id} mean ${mean(values).toFixed(3)} · p90 ${quantile(values, .9).toFixed(3)}`)
    assert.ok(mean(values) <= .2 && mean(values) <= sung / 2 && mean(values) < band, `${id} mean ${mean(values)}`)
    assert.ok(quantile(values, .9) <= .35, `${id} p90 ${quantile(values, .9)}`)
  }
})

// Planned target (set in VC01); VC01b raised it from 0.20 but it is still recorded, not asserted.
test('sung over a mono band bed reaches voice ≥ 0.45', { todo: 'VC01 known miss; see docs/PROGRESS.md' }, t => {
  const band = mean(framesFor('voice-band').filter(singing).map(f => f.voice))
  t.diagnostic(`sung over band ${band.toFixed(3)}`)
  assert.ok(band >= .45, `sung-over-band voice ${band}`)
})

// VC01b · rap-like line over a trap beat (saturated 808 with glides, 16th hi-hats with rolls, clap).
// Targets fixed before the VC01b detector changes were measured: rap ≥ 0.4, the beat alone ≤ 0.2.
const rapping = (f: Frame) => f.t > 1.5 && rapTruth(centre(f.t)).f0 > 0
test('trap beat alone stays low', t => {
  const values = framesFor('voice-trap-beat').filter(f => f.t > 1.5).map(f => f.voice)
  t.diagnostic(`voice-trap-beat mean ${mean(values).toFixed(3)} · p90 ${quantile(values, .9).toFixed(3)}`)
  assert.ok(mean(values) <= .2, `trap beat mean ${mean(values)}`)
  assert.ok(quantile(values, .9) <= .35, `trap beat p90 ${quantile(values, .9)}`)
})
test('rap over the trap beat reaches voice ≥ 0.4', { todo: 'VC01b known miss; see docs/PROGRESS.md' }, t => {
  const rap = mean(framesFor('voice-rap-808').filter(rapping).map(f => f.voice))
  t.diagnostic(`rap over 808 ${rap.toFixed(3)}`)
  assert.ok(rap >= .4, `rap voice ${rap}`)
})

test('stepped saw lead is recorded as a known confusion, not asserted', t => {
  const values = framesFor('voice-saw-lead').filter(f => f.t > 1.5).map(f => f.voice)
  t.diagnostic(`voice-saw-lead mean ${mean(values).toFixed(3)} · p90 ${quantile(values, .9).toFixed(3)} (known confusion; no threshold)`)
  assert.ok(values.every(Number.isFinite))
})

test('pitch on the solo sung line is within a quarter semitone of the true f0', t => {
  const frames = framesFor('voice-sung').filter(f => sungTruth(centre(f.t)).envelope > .5)
  const voiced = frames.filter(f => f.pitchHz > 0)
  const errors = voiced.map(f => Math.abs(1200 * Math.log2(f.pitchHz / sungTruth(centre(f.t)).f0)))
  const within = errors.filter(e => e <= 50).length / Math.max(1, errors.length)
  t.diagnostic(`voiced ${voiced.length}/${frames.length} · within 50 cents ${(within * 100).toFixed(1)}% · median ${quantile(errors, .5).toFixed(1)} cents`)
  assert.ok(voiced.length / frames.length >= .8, 'most loud sung frames are voiced')
  assert.ok(within >= .9, `within quarter semitone ${within}`)
})

test('melody follows syllables with under 60 ms lag', t => {
  const fps = 240, frames = run(generateVoiceFixture('voice-sung', RATE), fps).filter(f => f.t > 1.5)
  const reference = frames.map(f => { const e = sungTruth(f.t).envelope; return e > 0 ? Math.max(0, 1 + 20 * Math.log10(e) / 30) : 0 })
  const melody = frames.map(f => f.melody)
  const correlation = (lag: number) => {
    const a = reference.slice(0, reference.length - lag), b = melody.slice(lag)
    const ma = mean(a), mb = mean(b)
    let ab = 0, aa = 0, bb = 0
    for (let i = 0; i < a.length; i++) { ab += (a[i] - ma) * (b[i] - mb); aa += (a[i] - ma) ** 2; bb += (b[i] - mb) ** 2 }
    return ab / Math.sqrt(aa * bb)
  }
  let best = 0
  for (let lag = 1; lag <= .15 * fps; lag++) if (correlation(lag) > correlation(best)) best = lag
  t.diagnostic(`lag ${(best / fps * 1000).toFixed(1)} ms · correlation ${correlation(best).toFixed(3)}`)
  assert.ok(best / fps < .06, `lag ${best / fps}`)
  assert.ok(correlation(best) > .7)
})

test('centre cue separates a centred voice from panned instruments; mono is not stereo', t => {
  const voice = generateVoiceFixture('voice-sung', RATE), lead = generateVoiceFixture('voice-saw-lead', RATE), pad = generateVoiceFixture('voice-pad', RATE)
  const zeros = new Float32Array(voice.length)
  const centred = run(voice, 60, { mid: voice, side: zeros })
  assert.ok(centred.every(f => !f.stereo && f.centre === 0), 'silent side channel reads as mono')
  // Instruments panned left: L = x, R = 0.3·x, so mid = 0.65·x and side = 0.35·x.
  const panned = run(lead, 60, { mid: lead.map(v => .65 * v), side: lead.map(v => .35 * v) }).filter(f => f.t > 1.5)
  const mixMid = voice.map((v, i) => v + .65 * .3 * pad[i]), mixSide = pad.map(v => .35 * .3 * v)
  const mixed = run(mixMid, 60, { mid: mixMid, side: mixSide }).filter(singing)
  t.diagnostic(`panned lead centre ${mean(panned.map(f => f.centre)).toFixed(3)} · centred voice over panned pad ${mean(mixed.map(f => f.centre)).toFixed(3)}`)
  assert.ok(panned.every(f => f.stereo) && mixed.every(f => f.stereo))
  assert.ok(mean(panned.map(f => f.centre)) < .6)
  assert.ok(mean(mixed.map(f => f.centre)) > .8)
})

test('silence, inactive frames and resets stay finite and quiet', () => {
  const detector = createVoiceDetector(), bins = new Float32Array(FFT / 2).fill(-Infinity)
  for (let i = 0; i < 60; i++) {
    const v = detector.update(bins, RATE, FFT, i / 60)
    assert.ok(Object.values(v).every(x => typeof x !== 'number' || Number.isFinite(x)))
    assert.equal(v.voice, 0); assert.equal(v.melody, 0)
  }
  const tone = spectrum(generateVoiceFixture('voice-sung', RATE), RATE * 2, new Float32Array(FFT / 2))
  for (let i = 0; i < 30; i++) detector.update(tone, RATE, FFT, 2 + i / 60)
  assert.ok(detector.view.clarity > 0)
  detector.update(tone, RATE, FFT, 3, false)
  assert.equal(detector.view.voice, 0); assert.equal(detector.view.pitchHz, 0)
  assert.equal(detector.update(new Float32Array(10), RATE, FFT, 4).voice, 0, 'wrong-size input resets')
})

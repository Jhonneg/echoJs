// Runs samples through the app's own music analysis without playing them, one picture frame at a
// time, so a check can step the scene and always see the same thing.
import { createMusicAnalysis } from '../../audio/music/analysis.ts'
import { createStructure, followSong } from '../../audio/music/structure.ts'
import type { MusicFeaturesV1, OnsetBand, OnsetEvent } from '../../audio/musicFeatures.ts'

const FFT = 2048
// The browser's AnalyserNode spectrum: Blackman window, |X| / N in decibels.
function createSpectrum() {
  const shape = Float64Array.from({ length: FFT }, (_, n) => .42 - .5 * Math.cos(2 * Math.PI * n / FFT) + .08 * Math.cos(4 * Math.PI * n / FFT))
  const cos = Float64Array.from({ length: FFT / 2 }, (_, k) => Math.cos(2 * Math.PI * k / FFT)), sin = Float64Array.from({ length: FFT / 2 }, (_, k) => -Math.sin(2 * Math.PI * k / FFT))
  const flipped = Uint16Array.from({ length: FFT }, (_, n) => { let r = 0; for (let b = 1, m = FFT >> 1; m; b <<= 1, m >>= 1) if (n & b) r |= m; return r })
  const re = new Float64Array(FFT), im = new Float64Array(FFT)
  return (samples: Float32Array, end: number, out: Float32Array) => {
    for (let n = 0; n < FFT; n++) { const i = end - FFT + n; re[flipped[n]] = (i >= 0 && i < samples.length ? samples[i] : 0) * shape[n]; im[n] = 0 }
    for (let half = 1; half < FFT; half *= 2) for (let k = 0, stride = FFT / 2 / half; k < half; k++) {
      const c = cos[k * stride], s = sin[k * stride]
      for (let a = k; a < FFT; a += half * 2) {
        const b = a + half, xr = re[b] * c - im[b] * s, xi = re[b] * s + im[b] * c
        re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi
      }
    }
    for (let k = 0; k < FFT / 2; k++) out[k] = 20 * Math.log10(Math.hypot(re[k], im[k]) / FFT)
  }
}

const copy = (view: MusicFeaturesV1): MusicFeaturesV1 => ({ ...view, energy: { ...view.energy, six: { ...view.energy.six } }, context: { ...view.context },
  events: view.events.filter(e => view.updatedAtSeconds - e.emittedAtSeconds < .5), song: view.song && { ...view.song } })

/** The analysis's reading of `samples` at every picture frame. Heard at half volume, like a file in the app. */
export function analyse(samples: Float32Array, rate: number, fps = 60): MusicFeaturesV1[] {
  const analysis = createMusicAnalysis(), spectrum = createSpectrum(), bins = new Float32Array(FFT / 2), quiet = samples.map(v => v * .5), frames: MusicFeaturesV1[] = []
  for (let i = 1; i <= samples.length / rate * fps; i++) {
    spectrum(quiet, Math.round(i / fps * rate), bins)
    analysis.update(bins, rate, FFT, i / fps * 1000, true)
    frames.push(copy(analysis.reader.read()))
  }
  return frames
}

/** Harder than music gets: kicks at 174 beats a minute, with full-strength snares and hats as fast as the analysis can report them. */
export function hammering(seconds: number, fps = 60): MusicFeaturesV1[] {
  const spacing = .12, beat = 60 / 174, next = { low: 0, mid: .03, high: .06 }, song = createStructure(), events: OnsetEvent[] = [], frames: MusicFeaturesV1[] = []
  let sequence = 0
  for (let i = 1; i <= seconds * fps; i++) {
    const now = i / fps
    for (const band of ['low', 'mid', 'high'] as OnsetBand[]) if (now >= next[band]) {
      events.push({ session: 1, sequence: ++sequence, band, timeSeconds: now - .04, emittedAtSeconds: now, strength: 1 })
      next[band] += band === 'low' ? beat : spacing
    }
    const pulse = Math.exp(-(now % beat) / .1), roll = Math.exp(-(now % spacing) / .05)
    const six = { subBass: .2 + .8 * pulse, bass: .2 + .8 * pulse, lowMids: .1 + .8 * roll, highMids: .1 + .8 * roll, presence: .1 + .7 * roll, air: .1 + .6 * roll }
    followSong(song, six, true, 1 / fps, now)
    frames.push({ version: 1, session: 1, frame: i, updatedAtSeconds: now, status: 'active', sampleRate: 48000, fftSize: FFT, energy: { low: six.bass, mid: six.lowMids, high: six.presence, overall: .8, six },
      sequence, events: events.filter(e => now - e.emittedAtSeconds < .5), context: { intensity: .8, brightness: .6, brightnessValid: true, activity: .8 }, song: { ...song } })
  }
  return frames
}

// A generated song for the Neon City test page: no recordings, the same samples every time.
// 120 beats a minute. The bass leaves for the build and the breakdown and returns on each drop.
export const SONG_RATE = 48000
export const SONG_SECONDS = 32
export const BEAT = .5
export const SECTIONS = { groove: 0, build: 8, drop: 14, breakdown: 22, second: 26, end: 32 } as const
/** Where the shape of the song should land a drop, in seconds. */
export const DROPS = [SECTIONS.drop, SECTIONS.second] as const

const turn = 2 * Math.PI
const note = (steps: number) => 440 * 2 ** (steps / 12)
// Two bars of eighth notes over four chords, in semitones from A4.
const MELODY = [0, 3, 7, 12, 10, 7, 3, 7, -4, 0, 3, 8, 7, 3, 0, 3, -9, -5, 0, 3, 7, 3, 0, -5, -7, -2, 2, 5, 10, 5, 2, -2]
const BASS = [-36, -40, -45, -43]

type Hit = { time: number, band: 'kick' | 'snare' | 'hat', loud: number }
/** Every drum hit in the song, in order. */
export const HITS: readonly Hit[] = (() => {
  const hits: Hit[] = [], S = SECTIONS
  for (let step = 0; step < SONG_SECONDS * 8; step++) {
    const time = step / 8, sixteenth = step % 4, beat = Math.floor(step / 4), full = time < S.build || (time >= S.drop && time < S.breakdown) || time >= S.second
    const hard = time >= S.second
    if (full) {
      if (sixteenth === 0) hits.push({ time, band: 'kick', loud: 1 })
      if (hard && step % 16 === 14) hits.push({ time, band: 'kick', loud: .8 })
      if (sixteenth === 0 && beat % 2 === 1) hits.push({ time, band: 'snare', loud: 1 })
      if (sixteenth === 2) hits.push({ time, band: 'hat', loud: 1 })
      if (sixteenth % 2 === 1 && (hard || time >= S.drop)) hits.push({ time, band: 'hat', loud: .4 })
    } else if (time < S.drop) {
      // Kicks stop halfway, the snare roll doubles twice on its way up, then a short breath before the drop.
      const k = (time - S.build) / (S.drop - S.build), every = k < .34 ? 4 : k < .67 ? 2 : 1
      if (sixteenth === 0 && k < .5) hits.push({ time, band: 'kick', loud: 1 })
      if (time < S.drop - .25 && step % every === 0) hits.push({ time, band: 'snare', loud: .65 + .35 * k })
      if (sixteenth === 2 && k < .67) hits.push({ time, band: 'hat', loud: .8 })
    }
  }
  return hits
})()

export function songSamples(seconds: number = SONG_SECONDS) {
  const S = SECTIONS, out = new Float32Array(Math.round(seconds * SONG_RATE))
  let seed = 1, previous = 0, high = 0
  const noise = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 2147483648 - 1 }
  // Chords, melody, bass and riser.
  for (let i = 0; i < out.length; i++) {
    const t = i / SONG_RATE, raw = noise(); high = .6 * (high + raw - previous); previous = raw
    const building = t >= S.build && t < S.drop, resting = t >= S.breakdown && t < S.second, k = building ? (t - S.build) / (S.drop - S.build) : 0
    const breath = building && t >= S.drop - .25 ? 0 : 1, chord = BASS[Math.floor(t / 2) % 4], step = Math.floor(t * 4), into = t * 4 - step
    let v = 0
    for (const up of [24, 31, 36]) v += Math.sin(turn * note(chord + up) * t) * (resting ? .045 : building ? .03 + .06 * k : .03)
    const pitch = note(MELODY[step % MELODY.length] + (building ? 12 * Math.floor(k * 2) : 0)), phase = pitch * t
    v += (Math.sin(turn * phase) + .4 * Math.sin(2 * turn * phase) + .2 * Math.sin(3 * turn * phase)) * Math.min(1, into * 6) * Math.exp(-into * 1.6) * (resting ? .1 : building ? .12 + .3 * k : .12)
    if (!resting) { // it fades out through the build
      const gap = Math.min(1, (t % BEAT) / .22) // the bass ducks under each kick
      v += Math.tanh(2.2 * Math.sin(turn * note(chord) * t)) * gap * (t >= S.second ? .21 : t >= S.drop ? .19 : building ? .06 * (1 - k) ** 2 : .06)
    }
    if (building) v += high * .24 * k * k
    out[i] = v * breath
  }
  for (const { time, band, loud } of HITS) {
    const from = Math.round(time * SONG_RATE), length = band === 'kick' ? .3 : band === 'snare' ? .16 : .06
    let phase = 0, before = 0, bright = 0
    for (let n = 0; n < length * SONG_RATE && from + n < out.length; n++) {
      const t = n / SONG_RATE, attack = Math.min(1, t / .002)
      if (band === 'kick') { phase += turn * (46 + 110 * Math.exp(-t / .028)) / SONG_RATE; out[from + n] += Math.sin(phase) * (time < S.build ? .36 : .56) * loud * attack * Math.exp(-t / .11) }
      else {
        const raw = noise(); bright = .55 * (bright + raw - before); before = raw
        out[from + n] += attack * loud * (band === 'snare' ? (raw * .3 + Math.sin(turn * 330 * t) * .42 + Math.sin(turn * 520 * t) * .22) * Math.exp(-t / .045) : bright * .62 * Math.exp(-t / .022))
      }
    }
  }
  for (let i = 0; i < out.length; i++) out[i] = Math.tanh(out[i] * 1.25) * .9 * Math.min(1, (out.length - i) / 2400)
  return out
}

/** The song as a WAV file, made on this computer when asked for. */
export function songFile() {
  const samples = songSamples(), data = new DataView(new ArrayBuffer(44 + samples.length * 2))
  const text = (at: number, words: string) => [...words].forEach((c, i) => data.setUint8(at + i, c.charCodeAt(0)))
  text(0, 'RIFF'); data.setUint32(4, 36 + samples.length * 2, true); text(8, 'WAVEfmt '); data.setUint32(16, 16, true); data.setUint16(20, 1, true); data.setUint16(22, 1, true)
  data.setUint32(24, SONG_RATE, true); data.setUint32(28, SONG_RATE * 2, true); data.setUint16(32, 2, true); data.setUint16(34, 16, true); text(36, 'data'); data.setUint32(40, samples.length * 2, true)
  samples.forEach((v, i) => data.setInt16(44 + i * 2, Math.round(v * 32767), true))
  return new File([data.buffer], 'ECHO test song.wav', { type: 'audio/wav' })
}

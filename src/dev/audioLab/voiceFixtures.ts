// VC01 · generated voice/instrument fixtures. Deterministic, mono, no recorded media.
export const VOICE_FIXTURE_IDS = ['voice-sung', 'voice-band', 'voice-pad', 'voice-saw-lead', 'voice-drums', 'voice-piano', 'voice-rap-808', 'voice-trap-beat'] as const
export type VoiceFixtureId = typeof VOICE_FIXTURE_IDS[number]
export const VOICE_FIXTURE_SECONDS = 12
export const voiceFixtures = VOICE_FIXTURE_IDS.map(id => ({ id, duration: VOICE_FIXTURE_SECONDS }))

const midiHz = (note: number) => 440 * 2 ** ((note - 69) / 12)
const VOWELS = [[700, 1220, 2600], [270, 2290, 3010], [300, 870, 2240]] as const // /a/ /i/ /u/
const BANDWIDTHS = [80, 90, 120] as const
const PHRASE_SECONDS = 3, SING_SECONDS = 2.4, NOTE_SECONDS = .6, SYLLABLE_SECONDS = .2, GLIDE_SECONDS = .08
const PHRASES = [[57, 59, 60, 62], [64, 62, 60, 59], [45, 47, 48, 50], [52, 50, 48, 47]] as const

// Ground truth for the sung line: f0 (Hz), envelope (0–1) and the vowel formants.
export function sungTruth(t: number) {
  const phrase = Math.floor(t / PHRASE_SECONDS), local = t - phrase * PHRASE_SECONDS
  const notes = PHRASES[phrase % PHRASES.length]
  const index = Math.min(3, Math.floor(local / NOTE_SECONDS)), inNote = local - index * NOTE_SECONDS
  const target = notes[index], from = index > 0 ? notes[index - 1] : target
  const glide = Math.min(1, inNote / GLIDE_SECONDS)
  const vibrato = 60 * Math.min(1, inNote / .25) * Math.sin(2 * Math.PI * 5.5 * t)
  const f0 = midiHz(from + (target - from) * glide) * 2 ** (vibrato / 1200)
  const syllable = Math.floor(local / SYLLABLE_SECONDS), u = local / SYLLABLE_SECONDS - syllable
  const edge = Math.min(1, local / .03, (SING_SECONDS - local) / .03)
  const envelope = local >= SING_SECONDS || local < 0 ? 0 : Math.max(0, edge) * (.15 + .85 * Math.sin(Math.PI * u) ** .8)
  const now = VOWELS[syllable % 3], before = VOWELS[(syllable + 2) % 3], blend = Math.min(1, u * SYLLABLE_SECONDS / .04)
  const formants = now.map((f, i) => before[i] + (f - before[i]) * blend)
  return { f0, envelope, voiced: envelope > 0, formants }
}

function random(seed: number) {
  let state = seed >>> 0 || 1
  return () => { state ^= state << 13; state ^= state >>> 17; state ^= state << 5; return (state >>> 0) / 0xffffffff * 2 - 1 }
}
// Cascade formant gain (Klatt-style resonators), 1 at DC.
function formantGain(frequency: number, formants: readonly number[]) {
  let gain = 1
  for (let i = 0; i < formants.length; i++) { const f = formants[i], b = BANDWIDTHS[i]; gain *= f * f / Math.hypot(f * f - frequency * frequency, b * frequency) }
  return gain
}
const normalize = (samples: Float32Array, peak: number) => {
  let max = 0
  for (const v of samples) max = Math.max(max, Math.abs(v))
  if (max > 0) for (let i = 0; i < samples.length; i++) samples[i] *= peak / max
  return samples
}

function sung(rate: number, length: number) {
  const out = new Float32Array(length), phases = new Float64Array(64), noise = random(0x564f4943)
  const block = 32
  const amps = new Float64Array(64)
  for (let start = 0; start < length; start += block) {
    const truth = sungTruth(start / rate)
    const count = Math.min(64, Math.floor(5000 / truth.f0))
    for (let h = 1; h <= count; h++) amps[h] = formantGain(h * truth.f0, truth.formants) / h // glottal 1/h² × lip radiation h
    for (let i = start; i < Math.min(length, start + block); i++) {
      const now = sungTruth(i / rate)
      let value = 0
      for (let h = 1; h <= count; h++) { phases[h] += 2 * Math.PI * h * now.f0 / rate; value += amps[h] * Math.sin(phases[h]) }
      out[i] = now.envelope * (value + .004 * noise())
    }
  }
  return normalize(out, .3)
}

function harmonicNote(out: Float32Array, rate: number, start: number, end: number, hz: number, gain: number, harmonics: number, decay: (h: number) => number, attack = .005, detuneCents = 0) {
  const first = Math.max(0, Math.floor(start * rate)), last = Math.min(out.length, Math.floor(end * rate))
  for (const detune of detuneCents ? [-detuneCents, detuneCents] : [0]) {
    const f = hz * 2 ** (detune / 1200)
    for (let h = 1; h <= harmonics && h * f < rate / 2 - 500; h++) {
      const w = 2 * Math.PI * h * f / rate, k = decay(h)
      for (let i = first; i < last; i++) {
        const t = (i - first) / rate
        const env = Math.min(1, t / attack, (end - i / rate) / .01) * Math.exp(-k * t)
        out[i] += gain / h * env * Math.sin(w * (i - first))
      }
    }
  }
}

function drums(rate: number, length: number) {
  const out = new Float32Array(length), noise = random(0x44524d53)
  let last = 0
  for (let i = 0; i < length; i++) {
    const t = i / rate, beat = t / .5, b = Math.floor(beat), tb = (beat - b) * .5
    const n = noise(), hp = n - last
    last = n
    const kick = Math.exp(-tb / .25) * Math.sin(2 * Math.PI * (50 * tb + 70 * .03 * (1 - Math.exp(-tb / .03))))
    const snare = b % 2 === 1 ? Math.exp(-tb / .12) * .6 * n + Math.exp(-tb / .08) * .4 * Math.sin(2 * Math.PI * 190 * tb) : 0
    const th = (t / .25 - Math.floor(t / .25)) * .25
    const hat = .25 * Math.exp(-th / .03) * hp
    out[i] = kick + snare + hat
  }
  return out
}
function bass(rate: number, length: number) {
  const out = new Float32Array(length)
  const roots = [33, 33, 36, 36, 31, 31, 28, 28]
  for (let n = 0; n * 1 < length / rate; n++) harmonicNote(out, rate, n, n + .95, midiHz(roots[n % roots.length]), 1, 3, () => .4, .01)
  return out
}
function pad(rate: number, length: number, seconds = 2) {
  const out = new Float32Array(length)
  const chords = [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 55, 59]]
  for (let n = 0; n * seconds < length / rate; n++) for (const note of chords[n % chords.length]) harmonicNote(out, rate, n * seconds, (n + 1) * seconds, midiHz(note), 1, 6, () => 0, .3, 6)
  return out
}
function sawLead(rate: number, length: number) {
  const out = new Float32Array(length), phase = new Float64Array(200)
  const melody = [69, 71, 72, 74, 76, 74, 72, 71, 69, 67, 69, 71, 72, 71, 69, 67]
  for (let i = 0; i < length; i++) {
    const t = i / rate, hz = midiHz(melody[Math.floor(t / .25) % melody.length])
    let value = 0
    for (let h = 1; h * hz < Math.min(8000, rate / 2 - 500); h++) { phase[h] += 2 * Math.PI * h * hz / rate; value += Math.sin(phase[h]) / h }
    out[i] = value * Math.min(1, t / .01, (length / rate - t) / .01)
  }
  return out
}
function piano(rate: number, length: number) {
  const out = new Float32Array(length)
  const melody = [60, 64, 67, 72, 65, 69, 72, 77, 62, 65, 69, 74, 59, 62, 67, 71]
  for (let n = 0; n * .5 < length / rate; n++) {
    harmonicNote(out, rate, n * .5, Math.min(length / rate, n * .5 + 1.5), midiHz(melody[n % melody.length]), 1, 12, h => 1.5 + .6 * h, .002)
    if (n % 4 === 0) harmonicNote(out, rate, n * .5, Math.min(length / rate, n * .5 + 2), midiHz(melody[n % melody.length] - 12), .7, 12, h => 1.2 + .6 * h, .002)
  }
  return out
}

// VC01b · rap-like line: speech intonation (no vibrato), 4–8 syllables/s with consonant gaps.
const BEAT = 60 / 140, SIXTEENTH = BEAT / 4, RAP_PHRASE = 8 * BEAT, RAP_SECONDS = 7 * BEAT
const RAP_VOWELS = [[700, 1220, 2600], [530, 1840, 2480], [270, 2290, 3010], [570, 840, 2410], [300, 870, 2240]] as const
const RAP_STEPS = [1, 1, 2, 1, 1, 1, 2, 1, 1, 1, 1, 2, 1, 1, 2, 1, 1, 2, 1, 1, 1, 1, 2, 1, 1, 1] // sixteenths per syllable
const RAP_PITCH = [0, 2, -1, 1, 3, 0, -2, 1, 2, -1, 0, -3, 1, 0, 2, -2, -1, 1, 0, -2, 2, -1, -3, 0, 1, -4] // semitones
export function rapTruth(t: number) {
  const phrase = Math.floor(t / RAP_PHRASE), local = t - phrase * RAP_PHRASE
  if (local < 0 || local >= RAP_SECONDS) return { f0: 0, envelope: 0, voiced: false, consonant: false, formants: RAP_VOWELS[0] as readonly number[] }
  let start = 0, index = 0
  while (index < RAP_STEPS.length - 1 && start + RAP_STEPS[index] * SIXTEENTH <= local) start += RAP_STEPS[index++] * SIXTEENTH
  const length = RAP_STEPS[index] * SIXTEENTH, u = (local - start) / length, gap = .035 / length
  const base = phrase % 2 ? 110 : 130
  const semis = RAP_PITCH[index] - 3 * local / RAP_SECONDS // declining phrase intonation
  const f0 = base * 2 ** ((semis - .5 * u) / 12) // small fall within each syllable
  const consonant = u < gap
  const nucleus = consonant ? 0 : Math.min(1, (u - gap) * length / .015) * (1 - .6 * ((u - gap) / (1 - gap)) ** 2) * Math.min(1, (1 - u) * length / .02)
  return { f0, envelope: Math.max(0, nucleus), voiced: nucleus > 0, consonant, formants: RAP_VOWELS[(index * 3 + phrase) % RAP_VOWELS.length] as readonly number[] }
}
function rap(rate: number, length: number) {
  const out = new Float32Array(length), phases = new Float64Array(64), amps = new Float64Array(64), noise = random(0x52415050)
  let last = 0
  for (let start = 0; start < length; start += 32) {
    const truth = rapTruth(start / rate)
    const count = truth.f0 ? Math.min(63, Math.floor(5000 / truth.f0)) : 0
    for (let h = 1; h <= count; h++) amps[h] = formantGain(h * truth.f0, truth.formants) / h
    for (let i = start; i < Math.min(length, start + 32); i++) {
      const now = rapTruth(i / rate), n = noise(), hiss = n - last
      last = n
      let value = 0
      if (now.f0) for (let h = 1; h <= count; h++) { phases[h] += 2 * Math.PI * h * now.f0 / rate; value += amps[h] * Math.sin(phases[h]) }
      out[i] = now.envelope * value + (now.consonant ? .5 * hiss : 0)
    }
  }
  return normalize(out, .3)
}
// VC01b · trap beat: saturated 808 with glides, 16th hi-hats with rolls, clap on beat 3.
function trapBeat(rate: number, length: number) {
  const out = new Float32Array(length), noise = random(0x54524150)
  const notes = [43.65, 43.65, 49, 41.2, 36.71, 43.65, 49, 55]
  let phase = 0, last = 0
  for (let i = 0; i < length; i++) {
    const t = i / rate, beat = Math.floor(t / BEAT), bar = Math.floor(beat / 4), inBar = t - bar * 4 * BEAT
    const hit = inBar < 2.5 * BEAT ? 0 : 2.5 * BEAT, slot = Math.floor(bar * 2 + (hit ? 1 : 0)), since = inBar - hit
    const target = notes[slot % notes.length], previous = notes[(slot + notes.length - 1) % notes.length]
    const hz = previous + (target - previous) * Math.min(1, since / .06)
    phase += 2 * Math.PI * hz / rate
    const sub = Math.tanh(2.5 * Math.sin(phase)) * Math.exp(-since / .9) * Math.min(1, since / .003)
    const n = noise(), hp = n - last
    last = n
    const sixteenth = t / SIXTEENTH, s16 = Math.floor(sixteenth) % 16
    const roll = s16 >= 12 && bar % 2 === 1, step = roll ? SIXTEENTH / 3 : SIXTEENTH
    const ht = t % step
    const hat = .3 * Math.exp(-ht / .02) * hp
    const beatInBar = Math.floor(inBar / BEAT), tb = inBar - beatInBar * BEAT
    const clap = beatInBar === 2 ? .8 * Math.exp(-tb / .1) * n * (1 + .5 * Math.sin(2 * Math.PI * 1100 * tb)) : 0
    out[i] = .9 * sub + hat + .5 * clap
  }
  return out
}

export function generateVoiceFixture(id: VoiceFixtureId, rate: number) {
  const length = Math.ceil(VOICE_FIXTURE_SECONDS * rate)
  switch (id) {
    case 'voice-sung': return sung(rate, length)
    case 'voice-band': {
      const voice = sung(rate, length), mix = new Float32Array(length)
      const parts = [[normalize(drums(rate, length), .25)], [normalize(bass(rate, length), .2)], [normalize(pad(rate, length), .1)]]
      for (let i = 0; i < length; i++) mix[i] = voice[i] + parts[0][0][i] + parts[1][0][i] + parts[2][0][i]
      return normalize(mix, .6)
    }
    case 'voice-pad': return normalize(pad(rate, length, 4), .3)
    case 'voice-saw-lead': return normalize(sawLead(rate, length), .3)
    case 'voice-drums': return normalize(drums(rate, length), .5)
    case 'voice-piano': return normalize(piano(rate, length), .4)
    case 'voice-rap-808': {
      const voice = rap(rate, length), beat = normalize(trapBeat(rate, length), .6), mix = new Float32Array(length)
      for (let i = 0; i < length; i++) mix[i] = voice[i] + beat[i]
      return normalize(mix, .7)
    }
    case 'voice-trap-beat': return normalize(trapBeat(rate, length), .6)
  }
}

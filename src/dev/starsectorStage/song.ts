// A generated song for the jump clip: calm, a build, a drop and a chorus. No recordings, the same samples every time.
export const SONG_RATE = 48000
export const SONG = { calm: 0, build: 8, drop: 14, end: 30 } as const
const BEAT = 60 / 128, turn = 2 * Math.PI
const note = (steps: number) => 440 * 2 ** (steps / 12)
const ROOTS = [-33, -37, -40, -35], TRIADS = [[0, 3, 7, 10], [0, 4, 7, 11], [0, 4, 7, 9], [0, 4, 7, 14]], RUN = [0, 2, 1, 3, 2, 1, 3, 2]

export function songSamples() {
  const out = new Float32Array(SONG.end * SONG_RATE), drums = new Float32Array(out.length)
  let seed = 7
  const noise = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 2147483648 - 1 }
  // Bars are counted from the drop, so it lands on a downbeat.
  const hit = (time: number, kind: 'kick' | 'snare' | 'hat', loud: number) => {
    const from = Math.round(time * SONG_RATE), length = kind === 'kick' ? .34 : kind === 'snare' ? .2 : .05
    let phase = 0, before = 0, bright = 0
    for (let n = Math.max(0, -from); n < length * SONG_RATE && from + n < out.length; n++) {
      const t = n / SONG_RATE, attack = Math.min(1, t / .0015), raw = noise()
      bright = .6 * (bright + raw - before); before = raw; phase += turn * (47 + 120 * Math.exp(-t / .026)) / SONG_RATE
      drums[from + n] += loud * attack * (kind === 'kick' ? Math.sin(phase) * Math.exp(-t / .13)
        : kind === 'snare' ? (bright * .5 + Math.sin(turn * 196 * t) * .35 * Math.exp(-t / .05)) * Math.exp(-t / .07) : bright * Math.exp(-t / .016))
    }
  }
  for (let step = -Math.floor(SONG.drop / BEAT) * 4; ; step++) {
    const time = SONG.drop + step * BEAT / 4, beat = ((step % 16) + 16) % 16
    if (time >= SONG.end) break
    if (time < SONG.build) { if (beat % 8 === 0) hit(time, 'kick', .3); if (beat % 4 === 2) hit(time, 'hat', .1) }
    else if (time < SONG.drop - .01) {
      const k = (time - SONG.build) / (SONG.drop - SONG.build)
      if (time < SONG.drop - BEAT && step % (k < .4 ? 4 : k < .75 ? 2 : 1) === 0) { hit(time, 'snare', .14 + .4 * k); if (step % 4 === 0) hit(time, 'kick', .34) }
    } else {
      if (beat % 4 === 0) hit(time, 'kick', .62)
      if (beat % 8 === 4) hit(time, 'snare', .4)
      if (beat % 4 === 2) hit(time, 'hat', .3)
      else if (beat % 2 === 1) hit(time, 'hat', .12)
    }
  }
  let last = 0, high = 0
  for (let i = 0; i < out.length; i++) {
    const t = i / SONG_RATE, sinceDrop = t - SONG.drop, bar = Math.floor(sinceDrop / (BEAT * 4)), chord = ((Math.floor(bar / 2) % 4) + 4) % 4, root = ROOTS[chord], triad = TRIADS[chord]
    const building = t >= SONG.build && t < SONG.drop, chorus = t >= SONG.drop, k = building ? (t - SONG.build) / (SONG.drop - SONG.build) : 0
    const raw = noise(); high = .62 * (high + raw - last); last = raw
    const pump = chorus ? Math.min(1, ((sinceDrop % BEAT) / BEAT) / .45) : 1
    let v = 0
    for (const up of triad) for (const cents of [-.06, .05]) { const p = (note(root + 24 + up + cents) * t) % 1; v += (Math.sin(turn * p) + (chorus ? .55 : .2 + .5 * k) * (2 * p - 1)) * (chorus ? .032 : .03 + .034 * k) }
    v *= pump
    const sixteenth = Math.floor(sinceDrop / (BEAT / 4)), into = sinceDrop / (BEAT / 4) - sixteenth, lead = note(root + 36 + triad[RUN[((sixteenth % 8) + 8) % 8]])
    v += (Math.sin(turn * lead * t) + .35 * Math.sin(2 * turn * lead * t)) * Math.min(1, into * 12) * Math.exp(-into * 2.4) * (chorus ? .085 : .075 + .13 * k)
    if (chorus) v += Math.tanh(2.4 * Math.sin(turn * note(root) * t)) * .26 * pump
    else v += Math.sin(turn * note(root) * t) * .1 * (building ? 1 - .7 * k : 1)
    if (building) v += high * .26 * k
    if (building && t > SONG.drop - BEAT * .75) v *= .12
    if (chorus) v += high * .22 * Math.exp(-sinceDrop / .7)
    out[i] = Math.tanh((v + drums[i]) * 1.15) * .92 * Math.min(1, t / .4, (SONG.end - t) / .5)
  }
  return out
}

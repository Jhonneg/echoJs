// What the song does to the daytime slope. A build sends light up the mountain, a drop tears petals loose that climb into a
// curtain in the sky, and the curtain comes down again when the song settles. Kicks send wind across the slope and notes light
// the clouds. The moments and their curves are the clip's: docs/evidence/lavender-peaks/sunlit-pass/source/timeline.py.
// Pure and testable, and nothing is allocated per frame.
import { createStructure, followSong, resetStructure } from '../../audio/music/structure.ts'
import { musicFeaturesFresh, type MusicFeatureReader, type MusicFeaturesV1, type OnsetEvent } from '../../audio/musicFeatures.ts'
import { clampSignal as clamp } from '../../audio/signal.ts'
import { crimsonLowAccentDrive as drive } from '../crimson-horizon/response.ts'
import { ease, STORY as VALLEY } from '../crimson-horizon/story.ts'
import { KICKS, NEVER, NOTES, type DayUniforms } from './frame.ts'

/** Times in seconds. When the big moment may come is Crimson Horizon's rule: rare, and early in a song only after a build. */
export const DAY = {
  rest: VALLEY.rest, early: VALLEY.early, clear: VALLEY.clear, build: VALLEY.build, grace: VALLEY.grace,
  loud: VALLEY.loud, quietFor: VALLEY.quietFor, noBass: VALLEY.noBass,
  // Without a drop, a long loud section brings a gentler one. `level` keeps a quiet song from counting as loud on its own scale.
  slow: { section: VALLEY.slow.section, for: VALLEY.slow.for, heard: VALLEY.slow.heard, rest: VALLEY.slow.rest, level: .3, power: .55 },
  // A single hard kick can pass for a drop. Without a build before it, the bass has to go on for this long after a moment.
  confirm: { after: .25, bass: .04, for: .09, within: 1 },
  hang: [8, 28] as const, fall: 6, // the curtain hangs this long at least and at most, and takes this long to come down
  small: { every: 6, clearOf: 5, lasts: 6 },
  // Stems lean back when the music holds its breath at the end of a build, or once a strong build has lasted. They always let go.
  lean: { strong: .85, lasted: 4, rise: 1.3, most: 2.2, again: 6, breath: 2.5 },
  // Many build-ups cut the bass while the highs climb, so the song as a whole doesn't get louder. `highs`: climb above the section's
  // average, from nothing to full. `bass`: a jump of the bass that means a new part has arrived instead. Only light and petals follow this.
  riser: { highs: [.012, .085], bass: [.04, .12] } as const,
  resting: .35, climbing: .6, // how much of a build shows in the petals, and on the mountain, while the next drop can't tear petals loose yet
  kick: { gap: .42, lasts: 3.8, fade: .35, rise: .035, fall: .22 }, // a new wave of wind at most this often; the light pulse answers every kick
  note: { gap: .15, lasts: 2.4, fade: .15 },
  // Between the big moments: petals on the wind, the clouds' speed and the wind's liveliness, each from rest to full music.
  air: { petals: [.12, 1], clouds: [1, 3.2], wind: [.25, 1] } as const,
  drift: 90, windWrap: 400 * Math.PI,
}

const ring = (size: number) => ({ size, next: 0, age: new Float64Array(size).fill(NEVER), power: new Float64Array(size), level: new Float64Array(size), place: new Float64Array(size), pitch: new Float64Array(size) })
type Ring = ReturnType<typeof ring>

export function createDayStory() {
  return {
    song: createStructure(), session: -1, sequence: 0,
    wind: 0, drift: 0, seconds: 0, // the clocks, each integrated so a change of speed never makes them jump
    petals: 0, travel: 0, lively: 0, // what keeps moving between the big moments
    glow: 0, bloom: 0, pulse: 0, intensity: 0, // light on the mountain, the curtain's light, the kicks' light, the song's loudness
    gust: 0, lean: 0, hover: 0,
    age: NEVER, fall: NEVER, small: NEVER, power: 0, // seconds since the big moment, since its curtain began to come down, since a smaller drop
    up: false, slow: false, opened: 0, air: 0, presence: 0, pace: 1,
    pulseSlow: 0, pulseFast: 0, leanLine: 0, leanFor: 0, leanSize: 0, leaning: false,
    // How long things have lasted, or how long ago they were.
    heard: 0, loudFor: 0, quiet: 0, noBass: 0, strongFor: 0, missing: Infinity,
    sinceUp: Infinity, sinceBuild: Infinity, sinceSmall: Infinity, sinceLean: Infinity, sinceKick: Infinity, sinceNote: Infinity,
    pending: NEVER, pendingBass: 0, pendingPower: 0,
    kicks: ring(KICKS), notes: ring(NOTES), phrase: 0, place: .5, tone: 0, spread: .05, toned: false,
  }
}
export type DayStory = ReturnType<typeof createDayStory>

const toward = (v: number, target: number, up: number, down: number, dt: number) => v < target ? Math.min(target, v + dt / up) : Math.max(target, v - dt / down)
const follow = (v: number, target: number, up: number, down: number, dt: number) => { const next = v + (target - v) * -Math.expm1(-dt / (target > v ? up : down)); return !target && next < 1e-4 ? 0 : next }

function clearRing(r: Ring) { r.age.fill(NEVER); r.power.fill(0); r.level.fill(0) }
function advanceRing(r: Ring, lasts: number, fade: number, dt: number) {
  for (let i = 0; i < r.size; i++) {
    if (r.age[i] < 0) continue
    r.age[i] += dt
    // The next one takes the oldest place, so that one bows out before it can be cut off.
    if (i === r.next) r.level[i] = Math.max(0, r.level[i] - dt / fade)
    if (r.age[i] > lasts || !r.level[i]) { r.age[i] = NEVER; r.power[i] = 0 }
  }
}
function push(r: Ring, power: number, place = 0, pitch = 0) {
  const i = r.next
  r.age[i] = 0; r.power[i] = power; r.level[i] = 1; r.place[i] = place; r.pitch[i] = pitch
  r.next = (i + 1) % r.size
}

/** Height of a note from where the sound's energy lies, measured against the song's own middle, so a dark song and a bright one both use all the clouds. */
function pitchOf(s: DayStory, view: MusicFeaturesV1, high: boolean) {
  const { six } = view.energy, treble = six.highMids + six.presence + six.air, balance = treble / (treble + six.lowMids + 1e-4)
  const tone = clamp(view.context.brightnessValid ? .5 * balance + .5 * view.context.brightness : balance)
  if (!s.toned) { s.tone = tone; s.toned = true }
  const off = tone - s.tone
  s.tone += off * .06; s.spread += (Math.abs(off) - s.spread) * .06
  return clamp(.5 + .22 * off / Math.max(.03, s.spread) + (high ? .14 : -.1) + .09 * Math.sin(2.1 * s.phrase))
}

function hear(s: DayStory, view: MusicFeaturesV1, event: OnsetEvent, amount: number) {
  const power = drive(event.strength) * amount
  if (!(power > .02)) return
  if (event.band === 'low') {
    // Quick rolls add less light each, so the pulse stays a pulse.
    const light = power * (.35 + .65 * ease(0, .36, s.sinceKick))
    s.pulseSlow += light; s.pulseFast += light
    if (s.kicks.age[(s.kicks.next + KICKS - 1) % KICKS] >= DAY.kick.gap || s.sinceKick >= DAY.kick.gap) push(s.kicks, power)
    s.sinceKick = 0
  } else if (s.sinceNote >= DAY.note.gap) {
    // The clip's phrase: it wanders from side to side and never lands twice in a row in the same spot.
    const i = s.phrase++
    let place = .39 + .32 * Math.sin(1.27 * i + 3.6) * (.72 + .28 * Math.cos(.31 * i)) + .04 * Math.sin(12.9 * i)
    if (Math.abs(place - s.place) < .08) place = s.place + (s.place > .39 ? -.12 : .12)
    s.place = place
    push(s.notes, (.3 + .6 * drive(event.strength)) * amount, place, pitchOf(s, view, event.band === 'high'))
    s.sinceNote = 0
  }
}

function begin(s: DayStory, slow: boolean, power: number) {
  s.up = true; s.slow = slow; s.age = 0; s.fall = NEVER; s.power = power; s.opened = 0; s.pending = NEVER; s.air = 1
}

export function updateDayStory(s: DayStory, reader: MusicFeatureReader, delta: number, now: number, reactivity: number, reduced: boolean) {
  const view = reader.read(), { song } = s, amount = clamp(reactivity), dt = Number.isFinite(delta) ? Math.min(.1, Math.max(0, delta)) : 0
  const ended = s.session !== view.session
  if (ended) {
    // Pausing also ends the session. Petals already in the air come down; everything counted about the last song is forgotten.
    resetStructure(song, view.song)
    s.session = view.session; s.sequence = view.sequence
    s.heard = s.loudFor = s.quiet = s.noBass = s.strongFor = 0
    s.pending = NEVER; s.toned = false; s.spread = .05
    s.sinceUp = s.sinceBuild = Infinity
  }
  const live = musicFeaturesFresh(view, now) && amount > 0, drops = song.drops
  s.missing = live ? 0 : s.missing + dt
  // A few late frames are not a pause: what is known about the song waits for them.
  if (live || s.missing >= DAY.grace) followSong(song, view.energy.six, live, dt, now)
  const drop = song.drops > drops
  const playing = amount > 0 && s.missing < DAY.grace && song.since > 0, section = clamp(song.section)
  const build = playing ? ease(DAY.build[0], DAY.build[1], song.build) : 0
  const rising = playing ? Math.max(build, ease(DAY.riser.highs[0], DAY.riser.highs[1], song.highShort - song.highSection) * (1 - ease(DAY.riser.bass[0], DAY.riser.bass[1], song.bassFast - song.bassRef))) : 0
  s.presence = toward(s.presence, amount, .5, 2, dt)
  const p = s.presence, fullness = live ? clamp(view.context.intensity) : 0, loudness = amount * fullness * 1.1 / (.1 + fullness)
  s.sinceUp = s.up ? 0 : s.sinceUp + dt
  s.sinceBuild = build >= DAY.clear.build ? 0 : s.sinceBuild + dt
  s.heard = playing ? s.heard + dt : 0
  s.loudFor = playing && section >= DAY.slow.section && song.short >= DAY.slow.level ? s.loudFor + dt : 0
  s.quiet = playing && section < DAY.loud ? s.quiet + dt : 0
  s.noBass = playing && song.bassFast < DAY.noBass.share * song.bassPeak ? s.noBass + dt : 0

  if (reduced) {
    // One still view. The light follows the song over several seconds, and nothing else happens.
    clearRing(s.kicks); clearRing(s.notes)
    s.age = s.fall = s.small = s.pending = NEVER
    if (s.up) s.sinceUp = 0
    s.up = s.slow = s.leaning = false
    s.power = s.opened = s.air = s.gust = s.bloom = s.pulse = s.pulseSlow = s.pulseFast = s.lean = s.leanLine = s.hover = s.petals = s.lively = 0
    s.glow = follow(s.glow, rising * amount, 3, 4, dt)
    s.intensity = follow(s.intensity, loudness, 3, 4, dt)
    s.sequence = Math.max(s.sequence, view.sequence)
    return
  }

  // The big moment.
  const built = s.sinceBuild <= DAY.clear.within, idle = s.age < 0
  const mayOpen = idle && s.sinceUp >= (built ? DAY.rest.built : DAY.rest.plain) && (built || s.heard >= DAY.early)
  s.sinceSmall += dt
  if (s.age >= 0) s.age += dt
  if (s.fall >= 0) s.fall += dt
  if (s.small >= 0 && (s.small += dt) > DAY.small.lasts) s.small = NEVER
  if (s.pending >= 0) {
    s.pending += dt
    const level = clamp(Math.max(view.energy.six.subBass, view.energy.six.bass))
    if (s.pending > DAY.confirm.after && level / (level + .18) > song.bassRef + DAY.confirm.bass) s.pendingBass += dt
    if (!playing || s.pending > DAY.confirm.within) s.pending = NEVER
    else if (s.pendingBass >= DAY.confirm.for) begin(s, false, s.pendingPower)
  }
  if (drop && playing) {
    if (mayOpen && built) begin(s, false, clamp(song.drop) * amount)
    else if (mayOpen) { s.pending = s.pendingBass = 0; s.pendingPower = clamp(song.drop) * amount }
    else if (s.sinceSmall >= DAY.small.every && (idle || s.age >= DAY.small.clearOf)) s.small = s.sinceSmall = 0
  } else if (idle && s.pending < 0 && s.loudFor >= DAY.slow.for && s.heard >= DAY.slow.heard && s.sinceUp >= DAY.slow.rest && build < .4) begin(s, true, DAY.slow.power * amount)
  if (s.up && (ended || !playing || s.age >= DAY.hang[1] || s.age >= DAY.hang[0] && (s.quiet >= DAY.quietFor || s.noBass >= DAY.noBass.after))) { s.up = false; s.fall = 0; s.sinceUp = ended ? Infinity : 0 }
  if (s.fall > DAY.fall) { s.age = s.fall = NEVER; s.power = s.opened = 0; s.slow = false }

  // The wind after it, and the colour the curtain gives the scene. Both are the clip's curves; a curtain cut short stops brightening.
  const a = Math.max(0, s.age)
  s.air = toward(s.air, s.up ? 1 : 0, .2, 1.5, dt)
  s.gust = -Math.expm1(-a / .16) * (.42 + .58 * Math.exp(-a / 1.5)) * (1 - ease(4, 9.5, a)) * ease(0, 1, s.air) * (.4 + .6 * s.power) * p
  if (s.up) s.opened = Math.min(1, s.opened + dt / 2.7)
  s.bloom = ease(0, 1, s.opened) * (1 - ease(.5, 3.8, s.fall)) * (.55 + .45 * s.power) * p

  // The build. After a drop its light stays for a moment and then flows out with the petals.
  const ready = !s.up && s.sinceUp >= DAY.rest.built, shown = ready ? 1 : DAY.resting, held = s.age >= 0 && s.age < .4
  if (!held) s.glow = follow(s.glow, s.age >= 0 && s.age < 4 ? 0 : rising * (ready ? 1 : DAY.climbing) * amount, .5, 1, dt)
  s.hover = follow(s.hover, s.age >= 0 ? 0 : ease(.3, 1, rising) * shown * amount, .8, s.age >= 0 ? .35 : 1.2, dt)
  s.strongFor = build >= DAY.lean.strong ? s.strongFor + dt : 0
  s.sinceLean += dt
  const breath = built && playing && (song.gap > .04 || song.energy < .82 * song.short || song.bassRef > .1 && song.bassFast < .7 * song.bassRef)
  if (!s.leaning && s.age < 0 && s.leanLine === 0 && (breath ? s.sinceLean >= DAY.lean.breath : s.strongFor >= DAY.lean.lasted && s.sinceLean >= DAY.lean.again)) { s.leaning = true; s.leanFor = 0; s.leanSize = shown * amount }
  if (s.leaning) {
    s.leanFor += dt
    if (drop || s.age >= 0 || !playing || s.leanFor > DAY.lean.most) { s.leaning = false; s.sinceLean = 0 }
  }
  s.leanLine = toward(s.leanLine, s.leaning ? 1 : 0, DAY.lean.rise, drop || s.age >= 0 || s.small >= 0 ? .14 : .9, dt)
  s.lean = ease(0, 1, s.leanLine) * s.leanSize

  // Kicks and notes.
  s.sinceKick += dt; s.sinceNote += dt
  advanceRing(s.kicks, DAY.kick.lasts, DAY.kick.fade, dt)
  advanceRing(s.notes, DAY.note.lasts, DAY.note.fade, dt)
  s.pulseSlow *= Math.exp(-dt / DAY.kick.fall); s.pulseFast *= Math.exp(-dt * (1 / DAY.kick.fall + 1 / DAY.kick.rise))
  if (s.pulseSlow < 1e-4) s.pulseSlow = s.pulseFast = 0
  for (let i = 0; i < view.events.length; i++) {
    const event = view.events[i]
    if (event.sequence <= s.sequence) continue
    s.sequence = event.sequence
    if (live && now - event.emittedAtSeconds <= .25) hear(s, view, event, amount)
  }
  s.sequence = Math.max(s.sequence, view.sequence)
  const beat = s.pulseSlow - s.pulseFast
  s.pulse = beat < .5 ? beat : .5 + .25 * -Math.expm1((.5 - beat) / .25) // never above .75, however fast the kicks come

  s.intensity = follow(s.intensity, loudness, 1.8, 2.6, dt)
  const [least, most] = DAY.air.petals, wind = DAY.air.wind, clouds = DAY.air.clouds
  s.petals = follow(s.petals, least + (most - least) * s.intensity, .8, 2, dt)
  s.lively = follow(s.lively, wind[0] + (wind[1] - wind[0]) * s.intensity, .8, 2, dt)
  s.travel += dt * (clouds[0] + (clouds[1] - clouds[0]) * s.intensity + 1.5 * s.gust)
  s.pace = follow(s.pace, 1 + .55 * s.intensity + .4 * s.gust, .6, 1.5, dt)
  s.wind = (s.wind + dt * s.pace) % DAY.windWrap
  s.drift = (s.drift + dt * (1 + s.intensity) / DAY.drift) % 1
  s.seconds += dt
}

export function applyDayStory(s: DayStory, uniforms: DayUniforms) {
  uniforms.clock.value.set(s.wind, s.drift, s.seconds, 0)
  uniforms.air.value.set(s.petals, s.travel, s.lively, 0)
  uniforms.light.value.set(s.glow, s.bloom, s.pulse, s.intensity)
  uniforms.gust.value.set(s.age, s.gust, s.lean, s.small)
  uniforms.petals.value.set(s.age, s.fall, s.hover, s.power)
  for (let i = 0; i < KICKS; i++) uniforms.kicks.value[i].set(s.kicks.age[i], s.kicks.power[i] * s.kicks.level[i])
  for (let i = 0; i < NOTES; i++) uniforms.notes.value[i].set(s.notes.age[i], s.notes.power[i] * s.notes.level[i], s.notes.place[i], s.notes.pitch[i])
}

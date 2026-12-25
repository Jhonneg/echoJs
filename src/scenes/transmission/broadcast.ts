import { musicFeaturesFresh, type MusicFeaturesV1 } from '../../audio/musicFeatures.ts'

export const channels = ['test', 'liquid', 'commercial', 'vector', 'afterHours'] as const

export function createBroadcast() {
  return {
    session: -1, hold: 0, time: 0, low: 0, mid: 0, high: 0, frame: -1,
    channel: 0, elapsed: 0, sequence: 0, lastDrop: -Infinity, rest: 0,
    cutAt: -Infinity, dropCut: false,
    recent: [0, 0, 0], baseline: [0, 0, 0], shift: 0, primed: false,
  }
}
export type Broadcast = ReturnType<typeof createBroadcast>

// Use wall time so a late frame or a return from reduced motion can't
// stretch a brief tuning effect. One means the picture is locked.
export function tuningProgress(b: Broadcast, now: number) {
  const age = now - b.cutAt
  return age >= 0 ? Math.min(1, age / (b.dropCut ? .36 : .24)) : 1
}

function follow(level: number, input: number, dt: number) {
  const target = input / (.15 + .85 * input)
  return level + (target - level) * -Math.expm1(-dt / (target > level ? .045 : .23))
}

// Compare the balance of the mix over two timescales. A volume change alone
// leaves the shares unchanged. Ignore a lone drum hit or a very short fill.
const bands = ['low', 'mid', 'high'] as const
function mixChanged(b: Broadcast, energy: MusicFeaturesV1['energy'], dt: number) {
  const sum = energy.low + energy.mid + energy.high
  const fast = b.primed ? -Math.expm1(-dt / .38) : 1
  const slow = b.primed ? -Math.expm1(-dt / 2.5) : 1
  let difference = 0
  for (let i = 0; i < bands.length; i++) {
    const share = energy[bands[i]] / sum
    b.recent[i] += (share - b.recent[i]) * fast
    b.baseline[i] += (share - b.baseline[i]) * slow
    difference = Math.max(difference, Math.abs(b.recent[i] - b.baseline[i]))
  }
  b.primed = true
  b.shift = difference > .21 ? b.shift + dt : 0
  return b.shift >= .28
}

function freshAccent(features: MusicFeaturesV1, sequence: number, now: number) {
  for (let i = features.events.length - 1; i >= 0; i--) {
    const hit = features.events[i]
    if (hit.sequence <= sequence) break
    const age = now - hit.timeSeconds
    if (hit.session === features.session && age >= 0 && age <= .25 &&
        hit.band !== 'high' && hit.strength >= .025) return true
  }
  return false
}

function edit(b: Broadcast, features: MusicFeaturesV1, now: number, dt: number) {
  const lastDrop = features.song?.lastDrop ?? -Infinity
  const drop = lastDrop > b.lastDrop && now >= lastDrop && now - lastDrop <= .25
  const returning = b.rest >= .35
  const change = mixChanged(b, features.energy, dt)
  const building = (features.song?.build ?? 0) > .22
  // Give a drop priority. Otherwise leave space to read each picture, and
  // prefer a phrase break or a change in the mix to an ordinary accent.
  const cut = (drop && b.elapsed >= 2.5) ||
    (!building && b.elapsed >= 4 && (returning || change)) ||
    (!building && b.elapsed >= 8 && freshAccent(features, b.sequence, now)) ||
    b.elapsed >= (building ? 18 : 13)
  // The mix can change a few frames before the detector confirms the
  // bass drop. Finish that same retune with a collapse, without skipping
  // the channel we just selected.
  if (cut || (drop && !b.dropCut && tuningProgress(b, now) < 1)) {
    b.cutAt = now
    b.dropCut = drop
  }
  if (cut) {
    b.channel = (b.channel + 1) % channels.length
    b.elapsed = 0
    b.frame = -1
    b.primed = false
    b.shift = 0
  }
  b.rest = 0
}

// Analysis can re-prime after a stall. Discard historical cues then, but
// only rewind the program when playback stops.
export function advanceBroadcast(b: Broadcast, features: MusicFeaturesV1, now: number, delta: number) {
  const dt = Number.isFinite(delta) ? Math.max(0, Math.min(.25, delta)) : 0
  const { low, mid, high } = features.energy
  const peak = Math.max(low, mid, high)
  const live = musicFeaturesFresh(features, now) && Number.isFinite(peak) && Math.min(low, mid, high) >= 0
  const lastDrop = features.song?.lastDrop ?? -Infinity
  if (!live || features.session !== b.session || features.sequence < b.sequence) {
    b.cutAt = -Infinity
    b.hold = b.low = b.mid = b.high = b.rest = b.shift = 0
    b.frame = -1
    b.primed = false
    b.session = live ? features.session : -1
    b.sequence = features.sequence
    b.lastDrop = lastDrop
  }
  if (features.status === 'inactive') b.time = b.channel = b.elapsed = 0
  if (live && peak > .004) {
    b.hold = .55
    b.elapsed += dt
    edit(b, features, now, dt)
  } else if (live) {
    b.rest += dt
    b.hold = Math.max(0, b.hold - dt)
  }
  b.sequence = features.sequence
  b.lastDrop = lastDrop
  if (!b.hold) {
    b.low = b.mid = b.high = b.shift = 0
    b.primed = false
    b.frame = -1
    return null
  }
  b.low = follow(b.low, Math.min(1, low), dt)
  b.mid = follow(b.mid, Math.min(1, mid), dt)
  b.high = follow(b.high, Math.min(1, high), dt)
  b.time += dt
  return channels[b.channel]
}

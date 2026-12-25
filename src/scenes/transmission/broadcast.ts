import { musicFeaturesFresh, type MusicFeaturesV1 } from '../../audio/musicFeatures.ts'

export const channels = ['test', 'liquid', 'commercial', 'vector'] as const
export const channelSeconds = 8

export function createBroadcast() {
  return { session: -1, hold: 0, time: 0, low: 0, mid: 0, high: 0, frame: -1 }
}
export type Broadcast = ReturnType<typeof createBroadcast>

function follow(level: number, input: number, dt: number) {
  const target = input / (.15 + .85 * input)
  return level + (target - level) * -Math.expm1(-dt / (target > level ? .045 : .23))
}

// Short rests keep the signal. A stopped source returns to the station ID.
// Analysis can also start a new session after a rendering stall. In that case
// clear stale levels but keep our place in the program.
export function advanceBroadcast(b: Broadcast, features: MusicFeaturesV1, now: number, delta: number) {
  if (features.session !== b.session) {
    b.hold = b.low = b.mid = b.high = 0
    b.frame = -1
    b.session = features.session
  }
  if (features.status === 'inactive') b.time = 0
  const dt = Number.isFinite(delta) ? Math.max(0, Math.min(.25, delta)) : 0
  const { low, mid, high } = features.energy
  const peak = Math.max(low, mid, high)
  const live = musicFeaturesFresh(features, now) && Number.isFinite(peak) && Math.min(low, mid, high) >= 0
  if (!live) b.hold = 0
  else if (peak > .004) b.hold = .55
  else b.hold = Math.max(0, b.hold - dt)
  if (!b.hold) {
    b.low = b.mid = b.high = 0
    b.frame = -1
    return null
  }
  b.low = follow(b.low, Math.min(1, low), dt)
  b.mid = follow(b.mid, Math.min(1, mid), dt)
  b.high = follow(b.high, Math.min(1, high), dt)
  b.time = (b.time + dt) % (channels.length * channelSeconds)
  return channels[Math.floor(b.time / channelSeconds)]
}

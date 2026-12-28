// One jump, frame by frame: out of today's view of The Abyss and into Aurelia's rings. The app's own flight decides
// when to charge, jump and arrive, from the app's own analysis of a generated song.
//
// Inside the rings only two things follow the music: the ship's speed, and Aurelia's lightning on bass hits.
import { trailCount } from '../../scenes/starsector/streaks'
import { FLIGHT, updateFlight } from '../../scenes/starsector/flight'
import { createTunnel, updateTunnel } from '../../scenes/starsector/hyperdrive'
import { recordResonance } from '../../scenes/starsector/resonance'
import { updateRouteMap } from '../../scenes/starsector/routeMap'
import { analyse } from '../neonCity/offline'
import { aureliaInside, HEIGHT } from './aurelia'
import { createGlass } from './cockpit'
import { SONG_RATE, songSamples } from './song'
import type { Stage } from './stage'

export const FPS = 60
const CRUISE = 13 // units a second at an ordinary loudness
export function createClip(stage: Stage) {
  const frames = analyse(songSamples(), SONG_RATE, FPS), instruments = createGlass(3), { flight: s, map, resonance } = instruments, tunnel = createTunnel(), rings = aureliaInside(), { u } = stage, dt = 1 / FPS
  s.routeTime = 38; s.regionDistance = 14; s.distance = 9; s.clock = 21; s.abyss = 1; map.ship = 3.4
  let at = 0, pace = 1, since = 0
  function advance() {
    const view = frames[at++]
    updateFlight(s, view, view.updatedAtSeconds, dt, 1, false, { x: 0, y: 0 }); updateTunnel(tunnel, s)
    recordResonance(resonance, s, dt); updateRouteMap(map, s, dt, false)
    u.clockTime.value = s.clock; u.travel.value = s.distance; u.rockDepths.value = s.rockDepths; u.rush.value = s.rush; u.region.value = s.region; u.passage.value = -Math.expm1(-s.regionDistance / 24)
    u.vesper.value = s.vesper; u.glacialis.value = s.glacialis; u.abyss.value = s.abyss; u.intensity.value = s.intensity; u.iceLight.value = s.iceLight; u.tailLight.value = s.tailLight
    u.warp.value = tunnel.warp; u.arrival.value = tunnel.arrival; u.shift.value = s.shift; u.tunnelColours.value = tunnel.colours; u.tunnelGlow.value = tunnel.glow; u.charge.value = s.charge; u.speed.value = s.speed
    u.activity.value = s.rhythm; u.bass.value = s.bass; u.sub.value = s.sub; u.mids.value = s.lowMid + .46 * s.ping; u.melody.value = s.highMid + .55 * s.ping; u.air.value = s.air; u.glint.value = s.spark + .48 * s.presence
    u.hue.value = s.color; u.beat.value = s.kick; u.bassPulse.value = s.bassPulse; u.meters.value = s.meters; u.waveAge.value = s.waveAge; u.waveStrength.value = s.waveStrength; u.thrust.value = s.thrust
    u.alternate.value = s.detector.alternate * s.kick; u.dropFlash.value = s.dropFlash; u.strikes.value = s.strikes.data; u.sighting.value.set(s.sighting.place, s.sighting.age, s.sighting.seed)
    u.trailOffset.value = s.trails.offset; u.trailLevel.value = s.trails.level; u.trailSurge.value = s.trails.surge
    if (inside()) {
      // Out of the tunnel at great speed, a little high, then settling just above the ice.
      since += dt
      const loud = .7 + .5 * s.structure.section, settle = Math.exp(-since / .55)
      pace += (loud - pace) * -Math.expm1(-dt / 1.5)
      rings.eye.y = HEIGHT + 4.2 * Math.exp(-since / 1.1) * (1 + since / 1.1)
      rings.fly(dt * CRUISE * (pace + 7 * settle), pace + 7 * settle, dt)
      rings.strikes.value.set(s.strikes.data)
    }
    stage.dim.value = s.phase === 'exit' ? 1 - s.elapsed / FLIGHT.exit : inside() ? 0 : 1
    stage.dust.setDrawRange(0, stage.dim.value > 0 ? 6 * trailCount(s.trails, false) : 0)
  }
  // The route goes from The Abyss (3) round to Aurelia (0).
  const inside = () => s.region === 0
  const draw = () => stage.draw(inside() ? rings : undefined, instruments)
  return {
    length: frames.length,
    /** Fly on to this frame and draw it. Frames can't be drawn twice or in reverse. */
    show(frame: number) { while (at <= frame && at < frames.length) advance(); draw() },
    time: () => stage.time(inside() ? rings : undefined),
    get phase() { return s.phase },
  }
}

/** The frames from..to as H.264, in base64 pieces for the script that puts the film together. */
export async function film(stage: Stage, clip: ReturnType<typeof createClip>, from: number, to: number, take: (piece: string) => Promise<unknown>) {
  const { width, height } = stage.canvas, picture = new OffscreenCanvas(width, height), c = picture.getContext('2d', { alpha: false })!
  let parts: Uint8Array[] = [], failed: unknown
  const encoder = new VideoEncoder({ output: chunk => { const bytes = new Uint8Array(chunk.byteLength); chunk.copyTo(bytes); parts.push(bytes) }, error: error => { failed = error } })
  encoder.configure({ codec: 'avc1.640033', width, height, framerate: FPS, bitrate: 70_000_000, latencyMode: 'quality', avc: { format: 'annexb' } })
  const send = async () => {
    const sent = parts; parts = []
    if (sent.length) await take(await new Promise<string>(resolve => { const reader = new FileReader(); reader.onload = () => resolve((reader.result as string).split(',')[1]); reader.readAsDataURL(new Blob(sent as BlobPart[])) }))
  }
  for (let i = from; i < to; i++) {
    clip.show(i); c.drawImage(stage.canvas, 0, 0); c.drawImage(stage.glass, 0, 0, width, height)
    const frame = new VideoFrame(picture, { timestamp: (i - from) * 1e6 / FPS }); encoder.encode(frame, { keyFrame: (i - from) % 60 === 0 }); frame.close()
    while (encoder.encodeQueueSize > 6) await new Promise(resolve => setTimeout(resolve, 2))
    if (failed) throw failed
    if (i % 30 === 0) await send()
  }
  await encoder.flush(); await send(); encoder.close()
}

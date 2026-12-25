import { musicFeaturesFresh, type MusicFeaturesV1 } from '../../audio/musicFeatures.ts'
import { createStructure, resetStructure, updateStructure } from '../../audio/music/structure.ts'
import { advanceRocks, ROCK_COUNT } from './asteroids.ts'
import { clearSighting, createSighting, updateSighting } from './sightings.ts'
import { createTrails, updateTrails } from './streaks.ts'
import { advanceStrikes, bassAttack, clearStrikes, createStrikes, launchStrike } from './strikes.ts'

type Phase = 'cruise' | 'charge' | 'ignition' | 'tunnel' | 'exit' | 'recovery'
export const ROUTE = ['Aurelia', 'Vesper', 'Glacialis', 'The Abyss'] as const
export const FLIGHT = {
  passage: 90,
  dissolve: 6,
  charge: 4,
  hitWindow: 1.65,
  minimumHits: 6,
  ignition: 0.85,
  minimumTunnel: 2,
  maximumTunnel: 4,
  release: 1.5,
  // The destination's colours pass over the ship in this time, before the earliest exit.
  shift: 1.7,
  exit: 0.85,
  recovery: 20,
  // Song structure: only a build this strong starts a charge, and the charge lets go once the
  // build falls below the hold level. A groove never charges the drive, so the gauge rising
  // always means a build. The charge never fills past the cap.
  buildCharge: 0.45,
  buildHold: 0.3,
  chargeCap: 0.9,
  // Until the jump commits, the tunnel stays mostly closed (this much warp at full charge), so the
  // jump itself opens it.
  heldWarp: 0.28,
  // Only a drop at the song's hype launches the jump: FIELD (section loudness) at or above
  // `hype`, either at the drop or within `hypeWindow` seconds after it, since FIELD catches up
  // with a new section over a second or so. Builds only charge the drive.
  hype: 0.8,
  hypeWindow: 3,
  // Every drop lands at once, whether or not it goes on to jump: a flash through the canopy.
  flash: 0.24,
}
const clamp = (x: number) => (Number.isFinite(x) ? Math.max(0, Math.min(1, x)) : 0)
const knee = (x: number) => clamp(x) / (0.14 + clamp(x))
const ease = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x))
const approach = (x: number, target: number, dt: number, tau: number) => x + (target - x) * -Math.expm1(-dt / tau)
// The structure thresholds were calibrated on Bloom's kneed six-band levels; feed the same.
const structureKnee = (x: number) => clamp(x) / (clamp(x) + 0.18)

function createDetector() {
  return {
    warm: 0,
    quiet: 0,
    section: 0,
    trend: 0,
    hits: new Float64Array(FLIGHT.minimumHits).fill(-Infinity),
    lastHit: { low: -Infinity, mid: -Infinity, high: -Infinity },
    lastBeat: -Infinity,
    alternate: 1,
    releaseTime: 0,
  }
}

export function createFlight() {
  return {
    phase: 'cruise' as Phase,
    elapsed: 0,
    session: -1,
    sequence: 0,
    detector: createDetector(),
    structure: createStructure(),
    trails: createTrails(),
    strikes: createStrikes(),
    sighting: createSighting(),
    dropFlash: 0,
    launch: 0, // warp when ignition began
    launchCharge: 0, // charge when ignition began
    armed: 0, // seconds left after a drop for FIELD to reach the hype and launch
    region: 0,
    visibleRegion: 0,
    routeTime: 0,
    vesper: 0,
    glacialis: 0,
    abyss: 0,
    iceLight: 0,
    tailLight: 0,
    charge: 0,
    warp: 0,
    shift: 0, // how far the tunnel has taken on the next destination's colours
    thrust: 0,
    build: 0,
    sub: 0,
    bass: 0,
    lowMid: 0,
    highMid: 0,
    presence: 0,
    air: 0,
    meters: new Float32Array(6),
    bassPulse: 0,
    waveAge: 1,
    rush: 0,
    run: 0,
    rockDepths: new Float32Array(ROCK_COUNT),
    waveStrength: 0,
    kick: 0,
    ping: 0,
    spark: 0,
    intensity: 0,
    rhythm: 0,
    color: 0.5,
    speed: 0,
    clock: 0,
    distance: 0,
    regionDistance: 0,
    lookX: 0,
    lookY: 0,
  }
}
export type Flight = ReturnType<typeof createFlight>

function enter(s: Flight, phase: Phase) {
  s.phase = phase
  s.elapsed = 0
}
// Commit the jump. A drop can launch from cruise or part way through a charge, so ignition
// grows the warp and the charge from their current values rather than snapping to full.
function launch(s: Flight) {
  s.launch = s.warp
  s.launchCharge = s.charge
  enter(s, 'ignition')
}
function arrive(s: Flight) {
  // The colours ahead are now the colours here, so the tunnel does not change on this frame.
  s.region = (s.region + 1) % ROUTE.length
  s.shift = 0
  s.sighting.visit++
  s.routeTime = 0
  s.regionDistance = 0
}

function readMusic(s: Flight, v: MusicFeaturesV1, now: number, dt: number, gain: number, reduced: boolean) {
  const d = s.detector
  const bands = v.energy.six
  const measure = (x: number, energy: number) => {
    const target = knee(energy) * gain
    return approach(x, target, dt, reduced ? 0.9 : target > x ? 0.045 : 0.28)
  }
  s.sub = measure(s.sub, bands.subBass)
  s.bass = measure(s.bass, bands.bass)
  s.lowMid = measure(s.lowMid, bands.lowMids)
  s.highMid = measure(s.highMid, bands.highMids)
  s.presence = measure(s.presence, bands.presence)
  s.air = measure(s.air, bands.air)
  // Instrument attacks follow the live energy before onset confirmation.
  // Keep the longer envelopes above for reflected light and celestial surfaces.
  function meter(i: number, energy: number, reference: number) {
    const value = clamp(energy)
    const target = (value / (value + reference)) * gain
    const current = s.meters[i]
    s.meters[i] = approach(current, target, dt, reduced ? 0.9 : target > current ? 0.011 : 0.095)
  }
  meter(0, bands.subBass, 0.072)
  meter(1, bands.bass, 0.085)
  meter(2, bands.lowMids, 0.055)
  meter(3, bands.highMids, 0.046)
  meter(4, bands.presence, 0.032)
  meter(5, bands.air, 0.021)
  s.intensity = approach(s.intensity, knee(v.context.intensity) * gain, dt, reduced ? 2 : 0.7)
  s.rhythm = approach(s.rhythm, clamp(v.context.activity) * gain, dt, reduced ? 2 : 0.4)
  s.color = approach(s.color, gain && v.context.brightnessValid ? clamp(v.context.brightness) : 0.5, dt, 2)
  s.kick *= Math.exp(-dt / 0.14)
  s.waveAge = Math.min(1, s.waveAge + dt)
  s.ping *= Math.exp(-dt / 0.42)
  s.spark *= Math.exp(-dt / 0.22)
  if (gain && !reduced && v.sequence > s.sequence) {
    for (const e of v.events) {
      if (e.session !== v.session || e.sequence <= s.sequence || now - e.timeSeconds > 0.35 || e.timeSeconds > now)
        continue
      const strength = clamp(e.strength * 3) * gain
      if (e.band === 'low') {
        s.kick = Math.max(s.kick, strength)
        s.waveAge = 0
        s.waveStrength = Math.sqrt(strength) * Math.sqrt(gain)
        if (strength > 0.08) launchStrike(s.strikes, s.waveStrength)
      }
      if (e.band === 'mid') s.ping = Math.max(s.ping, strength)
      if (e.band === 'high') s.spark = Math.max(s.spark, strength)
      // One broadband hit can light several instruments but adds only one rhythmic attack.
      if (strength > 0.08) {
        d.lastHit[e.band] = e.timeSeconds
        if (e.timeSeconds - d.hits[0] >= 0.08) {
          d.hits.copyWithin(1, 0, -1)
          d.hits[0] = e.timeSeconds
        }
      }
      if (e.band !== 'high' && strength > 0.08 && e.timeSeconds - d.lastBeat > 0.14) {
        d.lastBeat = e.timeSeconds
        d.alternate *= -1
      }
    }
  }
  if (gain && !reduced) launchStrike(s.strikes, gain * bassAttack(s.strikes, knee(Math.max(bands.subBass, bands.bass)), dt))
  else s.strikes.floor = -1
  s.sequence = v.sequence
  if (reduced || !gain) s.kick = s.ping = s.spark = 0
  s.bassPulse = clamp(0.56 * Math.max(s.meters[0], s.meters[1]) + 0.88 * s.kick)
  s.iceLight = clamp(s.bassPulse + 0.24 * s.sub)
  s.tailLight = clamp(0.65 * Math.max(s.meters[4], s.meters[5]) + 0.8 * s.spark)
}

// Busy rhythm keeps the tunnel open; once it eases, the tunnel releases.
function detect(s: Flight, v: MusicFeaturesV1, now: number, dt: number, audible: boolean) {
  const d = s.detector
  const level = audible ? clamp(v.energy.overall) : 0
  d.quiet = audible ? 0 : d.quiet + dt
  if (d.quiet > 1) d.warm = 0
  if (audible && !d.warm) d.section = d.trend = level
  if (audible) d.warm += dt
  d.trend = approach(d.trend, level, dt, 1.5)
  d.section = approach(d.section, level, dt, 7)
  const rising = d.warm > 3 ? clamp((d.trend - d.section) / 0.09) : 0
  s.build = approach(s.build, rising, dt, 0.7)
  const { low, mid, high } = d.lastHit
  const recent = now - 1
  const layered = (low > recent && mid > recent) || (high > recent && (low > recent || mid > recent))
  const dense = now - d.hits[FLIGHT.minimumHits - 1] < FLIGHT.hitWindow && now - d.hits[0] < 0.55
  const busy = layered && dense && v.context.activity > 0.32 && v.context.intensity > 0.045 && d.quiet < 0.55
  d.releaseTime = busy ? 0 : d.releaseTime + dt
}

function advance(s: Flight, dt: number, audible: boolean, reduced: boolean, dropped: boolean) {
  const d = s.detector
  const holding = s.structure.build >= FLIGHT.buildHold
  if (dropped) s.armed = FLIGHT.hypeWindow
  const jump = s.armed > 0 && s.structure.section >= FLIGHT.hype
  s.elapsed += dt
  switch (s.phase) {
    case 'cruise':
    case 'recovery': {
      if (audible) s.routeTime += dt
      if (s.routeTime >= FLIGHT.passage) {
        arrive(s)
        enter(s, 'recovery')
      }
      if (s.phase === 'recovery') {
        if (s.elapsed >= FLIGHT.recovery) enter(s, 'cruise')
        break
      }
      if (!reduced && s.routeTime < FLIGHT.passage - FLIGHT.dissolve) {
        if (jump) launch(s)
        else if (s.structure.build >= FLIGHT.buildCharge) enter(s, 'charge')
      }
      break
    }
    case 'charge':
      // The route keeps moving while a build holds the charge, and the charge lets go before the
      // next destination dissolves in.
      if (audible) s.routeTime += dt
      if (jump) {
        launch(s)
      } else if (d.quiet > 0.75 || !holding || s.routeTime >= FLIGHT.passage - FLIGHT.dissolve) {
        enter(s, 'cruise')
      } else {
        // The pickup begins as the build rises. Let softer beats slow the
        // remaining climb, without losing progress between kicks.
        // Hold short of full and leave the launch to a drop at the hype.
        const rate = 0.54 + 0.38 * s.thrust + 0.18 * s.build
        s.charge = Math.max(s.charge, Math.min(FLIGHT.chargeCap, clamp(s.charge + (dt * rate) / FLIGHT.charge)))
      }
      break
    case 'ignition':
      if (s.elapsed >= FLIGHT.ignition) enter(s, 'tunnel')
      break
    case 'tunnel':
      if (s.elapsed >= FLIGHT.maximumTunnel || (s.elapsed >= FLIGHT.minimumTunnel && d.releaseTime >= FLIGHT.release)) {
        arrive(s)
        enter(s, 'exit')
      }
      break
    case 'exit':
      if (s.elapsed >= FLIGHT.exit) {
        s.charge = s.warp = 0
        enter(s, 'recovery')
      }
      break
  }
  const mix = ease((s.routeTime - FLIGHT.passage + FLIGHT.dissolve) / FLIGHT.dissolve)
  const next = (s.region + 1) % ROUTE.length
  s.visibleRegion = mix >= 0.5 ? next : s.region
  const weight = (index: number) => (s.region === index ? 1 - mix : next === index ? mix : 0)
  s.vesper = weight(1)
  s.glacialis = weight(2)
  s.abyss = weight(3)
  if (s.phase === 'cruise' || s.phase === 'recovery') {
    // A rising build shows from its start.
    const pickup = 0.38 * clamp(s.structure.build / FLIGHT.buildCharge)
    // No pickup once the next destination is dissolving in: no charge can start then.
    const open = s.phase === 'cruise' && !reduced && s.routeTime < FLIGHT.passage - FLIGHT.dissolve
    const target = open ? pickup : 0
    s.charge = approach(s.charge, target, dt, 0.48)
    s.warp = approach(s.warp, FLIGHT.heldWarp * s.charge ** 1.4, dt, 0.28)
  } else if (s.phase === 'charge') {
    s.warp = approach(s.warp, FLIGHT.heldWarp * s.charge ** 1.4, dt, 0.28)
  } else if (s.phase === 'ignition') {
    const rise = ease(s.elapsed / FLIGHT.ignition)
    s.warp = s.launch + (1 - s.launch) * rise
    s.charge = s.launchCharge + (1 - s.launchCharge) * rise
  } else if (s.phase === 'tunnel') {
    s.warp = 1
  } else {
    s.warp = 1 - ease(s.elapsed / FLIGHT.exit)
    s.charge = s.warp
  }
  s.shift = s.phase === 'tunnel' ? ease(s.elapsed / FLIGHT.shift) : approach(s.shift, 0, dt, 0.28)
  // Skip the tunnel shader entirely once an interrupted transition settles.
  if (s.warp < 0.0001) s.warp = 0
  s.armed = s.phase === 'ignition' ? 0 : Math.max(0, s.armed - dt)
}

export const rockInView = (depth: number) => depth > 0

// Music changes forward travel only. The pilot controls the view.
function updateRush(s: Flight, now: number, dt: number, gain: number) {
  const hits = s.detector.hits
  const window = now - hits[hits.length - 1]
  const density = ease((2.45 - window) / 1.15)
  const recent = 1 - ease((now - hits[0] - 0.48) / 0.44)
  const { build, section } = s.structure
  // Loud choruses can mask subdivisions. Keep moving on a steady stream of
  // strong accents, but let a sustained chord or a quiet breakdown coast.
  const chorus = section * s.rhythm * ease((3.6 - window) / 0.64)
  const pace = recent * Math.max(density * (0.5 + 0.29 * s.rhythm + 0.25 * section), chorus)
  const target = gain * clamp(pace + 0.65 * build) * (1 - ease(s.warp / 0.65))
  s.rush = approach(s.rush, target, dt, target > s.rush ? 0.32 : 0.78)
  if (s.rush < 0.001) s.rush = 0
  if (s.warp >= 0.62) {
    s.rockDepths.fill(0)
    return
  }
  const spawning = s.rush > 0.16 && s.warp < 0.2
  if (!spawning && !s.rockDepths.some(rockInView)) return
  const distance = dt * Math.max(1.1, 0.25 + 2.4 * s.rush)
  advanceRocks(s.rockDepths, s.run, distance, spawning)
  s.run += distance
}

export function updateFlight(
  s: Flight,
  v: MusicFeaturesV1,
  now: number,
  delta: number,
  reactivity: number,
  reduced: boolean,
  pointer: { x: number; y: number }
) {
  const dt = Math.min(0.1, clamp(delta))
  const gain = musicFeaturesFresh(v, now) ? clamp(reactivity) : 0
  const audible = gain > 0 && v.energy.overall > 0.002
  const newSource = v.session !== s.session
  if (newSource || !gain || reduced) {
    if (newSource || s.detector.warm || s.detector.hits[0] !== -Infinity) {
      s.detector = createDetector()
      s.session = v.session
      s.sequence = v.sequence
    }
    if (newSource) resetStructure(s.structure, v.song)
    s.kick = s.spark = s.ping = s.build = 0
    s.waveAge = 1
    s.waveStrength = 0
    s.rush = 0
    s.armed = 0
    s.rockDepths.fill(0)
    if (!gain || newSource) s.meters.fill(0)
    // The ship has already arrived during the exit, so let that short moment finish.
    if (s.phase === 'exit') {
      if (reduced) enter(s, 'recovery')
    } else if (s.phase !== 'cruise' && s.phase !== 'recovery') enter(s, 'cruise')
    if (reduced) s.warp = s.charge = s.shift = 0
  }
  if (newSource || reduced) {
    clearStrikes(s.strikes)
    s.dropFlash = 0
  }
  advanceStrikes(s.strikes, dt)
  readMusic(s, v, now, dt, gain, reduced)
  if (gain && !reduced) detect(s, v, now, dt, audible)
  // Song structure over seconds: builds charge the drive, drops at the hype launch it.
  const six = v.energy.six
  const drops = s.structure.drops
  updateStructure(
    s.structure,
    structureKnee(Math.max(six.subBass, six.bass)),
    structureKnee((six.lowMids + six.highMids) / 2),
    structureKnee((six.presence + six.air) / 2),
    gain > 0 && !reduced,
    dt,
    now
  )
  const dropped = s.structure.drops > drops
  // A drop out of a build lands harder than a bare bass entrance.
  const hit = gain * s.structure.drop
  s.dropFlash = dropped ? hit : s.dropFlash * Math.exp(-dt / FLIGHT.flash)
  if (s.dropFlash < 0.002) s.dropFlash = 0
  updateTrails(s.trails, s.structure, dt, reduced || newSource ? 0 : gain)
  const demand = clamp(0.42 * s.intensity + 0.35 * s.rhythm + 0.54 * s.bassPulse + 0.24 * s.meters[3])
  s.thrust = approach(s.thrust, demand, dt, reduced ? 1 : demand > s.thrust ? 0.055 : 0.21)
  advance(s, dt, audible, reduced, dropped)
  if (!reduced && gain) updateRush(s, now, dt, gain)
  if (reduced) clearSighting(s.sighting)
  else {
    const steady = audible && s.armed === 0 && (s.phase === 'cruise' || s.phase === 'recovery')
    const leaving = FLIGHT.passage - FLIGHT.dissolve
    updateSighting(s.sighting, { place: s.region, routeTime: s.routeTime, leaving, steady, rush: s.rush, structure: s.structure }, dt)
  }
  const cruise = 0.06 + s.intensity * 0.18 + s.rhythm * 0.26 + s.rush * 0.95
  s.speed = approach(s.speed, cruise + s.charge * 0.35 + s.warp * (0.2 + 1.45 * s.thrust), dt, 0.14)
  if (!reduced) {
    s.clock += dt
    s.distance += dt * s.speed
    if (s.phase !== 'exit') s.regionDistance += dt * s.speed
  }
  const view = reduced ? 0 : 1 - s.charge * 0.8
  s.lookX = approach(s.lookX, view * pointer.x, dt, 0.25)
  s.lookY = approach(s.lookY, view * pointer.y, dt, 0.25)
}

// Charge can still cancel. Only advance the ship beyond cruise position once
// ignition commits the jump. The next leg starts as the destination appears.
export function routeProgress(s: Flight) {
  const cruise = clamp(s.routeTime / FLIGHT.passage)
  if (s.phase === 'ignition') return cruise + (1 - cruise) * 0.25 * ease(s.elapsed / FLIGHT.ignition)
  if (s.phase === 'tunnel') return cruise + (1 - cruise) * (0.25 + 0.75 * ease(s.elapsed / FLIGHT.minimumTunnel))
  return cruise
}

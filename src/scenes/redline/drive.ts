import { musicFeaturesFresh, type MusicFeaturesV1 } from '../../audio/musicFeatures.ts'

// Road and wheel travel share one coordinate in metres. Speeds are in m/s.
export const LOOP = 5000
export const CRUISE = 55 / 3.6
export const TOP_SPEED = 155 / 3.6
// An integer number of wheel turns avoids a jump at the loop boundary.
export const RADIUS = LOOP / (2300 * 2 * Math.PI)
const curvature = (2 * Math.PI) / LOOP

export function createDrive() {
  return { distance: 0, speed: CRUISE, acceleration: 0, turbineAngle: 0, turbo: 0, sustain: 0, actionSeconds: 0 }
}
export type DriveState = ReturnType<typeof createDrive>

export function targetSpeed(features: MusicFeaturesV1, now: number, reactivity: number) {
  const level = features.context.intensity
  if (!musicFeaturesFresh(features, now) || !Number.isFinite(level * reactivity)) return CRUISE
  // Use the shared slow envelope. Leave a noise floor and room for loud sections.
  const throttle = Math.min(1, Math.max(0, (level - 0.005) / 0.55))
  return CRUISE + (TOP_SPEED - CRUISE) * throttle * Math.min(1, Math.max(0, reactivity))
}

export function advance(drive: DriveState, seconds: number, target: number, reduced: boolean, sustain = 0) {
  if (reduced) {
    drive.turbo = drive.sustain = drive.actionSeconds = 0
    drive.speed = CRUISE
    drive.acceleration = 0
    return
  }
  if (!Number.isFinite(seconds) || seconds <= 0) return
  const dt = Math.min(0.1, seconds)
  // Time one continuous run, including brief gaps covered by the music hold.
  // A fresh drop gets its own launch even if the car was already moving fast.
  const held = drive.sustain > 0
  drive.sustain = Number.isFinite(sustain) ? Math.max(0, Math.min(1, sustain)) : 0
  if (drive.sustain > 0 && !held) drive.actionSeconds = 0
  else if (drive.sustain > 0 || drive.speed > 120 / 3.6) drive.actionSeconds += seconds
  else drive.actionSeconds = 0
  drive.turbo = drive.sustain * effectStrength(drive.actionSeconds)

  // Limit both the pull under power and the coast back to cruise. Ease off near
  // the target so the chassis settles even when the envelope changes direction.
  const error = target + (TOP_SPEED - target) * drive.sustain - drive.speed
  const pull = 5 + 5 * drive.turbo
  const change = Math.max(-4 * dt, Math.min(pull * dt, error * -Math.expm1(-dt / (1.25 - 0.65 * drive.turbo))))
  drive.distance = (drive.distance + (drive.speed + change / 2) * dt) % LOOP
  drive.speed += change
  drive.acceleration += (change / dt - drive.acceleration) * -Math.expm1(-dt / 0.32)
  // Wind stays steady even as the car accelerates.
  drive.turbineAngle = (drive.turbineAngle + dt * 1.152) % (2 * Math.PI)
}

export function framing(aspect: number, speed = CRUISE) {
  // Pull back along the same sightline to leave the horizon and lens unchanged.
  const tan = Math.max(0.395, Math.min(0.59, 0.79 / aspect))
  const pace = (speed - CRUISE) / (TOP_SPEED - CRUISE)
  const distance = 1.04 / Math.min(0.79 * 0.18, tan * aspect * 0.35) + 0.42 * pace
  return { fov: (Math.atan(tan) * 360) / Math.PI, z: 2.16 + distance, height: 0.52 + distance * tan * 0.66 }
}

export const bendCycles = 8
const bendPhase = 1.5
export function roadTurn(distance: number) {
  return Math.sin(distance * curvature * bendCycles + bendPhase)
}

// `dip` is how far a kick has pushed the body down, from about -0.2 to 1.
export function chassisPose({ distance, speed, acceleration }: DriveState, dip = 0) {
  const phase = distance * curvature
  // The road bends left for positive turn. Lateral load scales with speed squared.
  const turn = roadTurn(distance)
  const load = (speed / TOP_SPEED) ** 2
  return {
    heave: 0.007 * Math.sin(phase * 485) + 0.003 * Math.sin(phase * 1241) - 0.022 * dip,
    pitch: 0.003 * Math.sin(phase * 422) + 0.0028 * acceleration + 0.012 * dip,
    roll: -turn * (0.004 + 0.019 * load),
    turn,
    wheel: -distance / RADIUS,
  }
}

function ramp(value: number, start: number, end: number) {
  const t = Math.min(1, Math.max(0, (value - start) / (end - start)))
  return t * t * (3 - 2 * t)
}

function effectStrength(seconds: number) {
  return 1 - ramp(seconds, 12, 14)
}

export function peripheralBlur(speed: number) {
  return ramp(speed, 85 / 3.6, TOP_SPEED)
}

// Follow the road surface during acceleration. Whole cycles keep the loop seamless.
export function cameraVibration({ distance, acceleration }: DriveState) {
  const phase = distance * curvature
  const gain = ramp(acceleration, 0.5, 6)
  return gain * (0.005 * Math.sin(phase * 719) + 0.003 * Math.sin(phase * 1041))
}

export function fullThrottle(speed: number, sustain = 0, actionSeconds = 0) {
  return {
    wing: Math.max(sustain, ramp(speed, 100 / 3.6, 138 / 3.6)),
    trails: Math.max(sustain, ramp(speed, 120 / 3.6, TOP_SPEED)) * effectStrength(actionSeconds),
  }
}

import { createStructure, resetStructure, updateStructure } from '../../audio/music/structure.ts'
import type { MusicFeaturesV1 } from '../../audio/musicFeatures.ts'

export const MAX_STREAKS = 16

export function createStreaks() {
  return {
    structure: createStructure(), session: -1, sequence: 0, lastHit: -Infinity,
    buildProgress: 0, seed: 0,
    trails: Array.from({ length: MAX_STREAKS }, () => ({
      age: 0, life: 0, x: 0, height: 0, distance: 0, light: 0,
    })),
    // Packed sky positions, tail lengths and brightness for both cameras.
    points: new Float32Array(MAX_STREAKS * 4),
  }
}

type Streaks = ReturnType<typeof createStreaks>

function launch(sky: Streaks, light: number, delay = 0) {
  const trail = sky.trails.find(t => t.age >= t.life)
  if (!trail) return
  // A low-discrepancy sequence spreads successive hits across the sky.
  const n = ++sky.seed
  trail.x = ((n * .618034) % 1 - .5) * 1.88
  trail.height = .78 + .24 * ((n * .414214) % 1)
  trail.life = .68 + .34 * ((n * .732051) % 1)
  trail.distance = .48 + .18 * ((n * .236068) % 1)
  trail.age = -delay
  trail.light = light
}

function knee(value: number) {
  return Number.isFinite(value) && value > 0 ? value / (value + .18) : 0
}

export function updateStreaks(
  sky: Streaks, features: MusicFeaturesV1, now: number, dt: number, live: boolean, gain: number,
) {
  const session = live && gain ? features.session : -1
  if (sky.session !== session || features.sequence < sky.sequence) {
    resetStructure(sky.structure, features.song)
    sky.session = session
    sky.sequence = features.sequence
    sky.buildProgress = sky.seed = 0
    sky.lastHit = -Infinity
    for (const t of sky.trails) {
      // On pause let visible lights finish, but cancel pending launches.
      if (live || t.age <= 0) t.age = t.life
    }
  }

  if (live && gain) {
    // Match the six-band weighting used by Bloom and Redline.
    const bands = features.energy.six
    const bass = knee(Math.max(bands.subBass, bands.bass))
    const mids = knee((bands.lowMids + bands.highMids) / 2)
    const highs = knee((bands.presence + bands.air) / 2)
    const st = sky.structure
    const drops = st.drops
    updateStructure(st, bass, mids, highs, true, dt, now)
    const build = st.gap || !st.since ? 0 : st.build

    if (st.drops > drops) {
      // Spread a single shower across half a second, even on a long drop.
      for (let i = 0; i < 11; i++) launch(sky, .7 + .3 * st.drop, i * .05)
      sky.buildProgress = 0
    } else if (build > .1) {
      sky.buildProgress += dt * build * 4
      if (sky.buildProgress >= 1) {
        sky.buildProgress--
        launch(sky, .28 + .55 * build)
      }
    } else sky.buildProgress = 0

    if (features.sequence > sky.sequence && now - sky.lastHit >= .16) {
      for (const hit of features.events) {
        if (hit.session !== session || hit.sequence <= sky.sequence || hit.band !== 'high') continue
        const age = now - hit.timeSeconds
        if (!(age >= 0 && age <= .25 && hit.strength > 0)) continue
        launch(sky, .48 + .3 * Math.min(1, hit.strength) + .22 * build)
        sky.lastHit = now
        break
      }
    }
  }
  sky.sequence = features.sequence

  let index = 0
  for (const t of sky.trails) {
    if (!gain) t.age = t.life
    if (t.age >= t.life) continue
    t.age += dt
    if (t.age <= 0 || t.age >= t.life) continue
    const phase = t.age / t.life
    const fade = Math.min(1, t.age / .065, (1 - phase) * 3)
    sky.points[index++] = t.x
    sky.points[index++] = t.height - t.distance * phase
    sky.points[index++] = .09 + .09 * phase
    sky.points[index++] = t.light * fade * gain
  }
  sky.points.fill(0, index)
}

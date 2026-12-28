// Development page: how Starsector could look from inside its places. Not in the app or its build.
//   ?view=aurelia-outside | aurelia-inside | abyss-inside   a still picture   ?time=1 reports GPU time   ?hull=0 hides the cockpit
//   ?view=jump   the jump into Aurelia's rings, drawn frame by frame for scripts/film-starsector-jump.ts   &at=20 stops at a second
import { ROCK_COUNT } from '../../scenes/starsector/asteroids'
import { abyssInside } from './abyss'
import { aureliaInside } from './aurelia'
import { createClip, film, FPS } from './clip'
import { createGlass, poseGlass } from './cockpit'
import { createStage } from './stage'

const asked = new URLSearchParams(location.search), view = asked.get('view') ?? 'aurelia-outside', timed = asked.has('time')
const stage = await createStage(document.getElementById('root')!, asked.get('hull') !== '0')
if (view === 'jump') {
  const clip = createClip(stage), at = Number(asked.get('at') ?? 0)
  clip.show(Math.round(at * FPS))
  Object.assign(window, { __inside: { ready: true, frames: clip.length, phase: clip.phase, spent: timed ? clip.time() : undefined,
    film: (from: number, to: number) => film(stage, clip, from, to, piece => (window as unknown as { take(piece: string): Promise<void> }).take(piece)) } })
} else {
  // The values the music would set, held at a loud moment.
  const abyss = view === 'abyss-inside', inside = view !== 'aurelia-outside', loud = inside ? 1 : .55, { u } = stage, instruments = createGlass(abyss ? 3 : 0)
  const held = { clockTime: 21, travel: 9, region: abyss ? 3 : 0, passage: .45, abyss: abyss ? 1 : 0, bass: .5 * loud, sub: .45 * loud, mids: .5, melody: .5, air: .3, glint: .3, beat: .4 * loud, activity: .5, bassPulse: .4 * loud, intensity: .5, rush: .4, speed: 1, alternate: .4 }
  for (const [name, value] of Object.entries(held)) u[name as keyof typeof held].value = value
  u.meters.value.set(inside ? [.52, .62, .44, .5, .4, .3] : [.34, .4, .3, .33, .26, .2]); u.rockDepths.value = Float32Array.from({ length: ROCK_COUNT }, (_, i) => .5 + (i * 37 % ROCK_COUNT) / ROCK_COUNT * 5.4)
  poseGlass(instruments, inside ? 0 : .3, inside ? .86 : .5)
  const place = inside ? abyss ? abyssInside() : aureliaInside() : undefined, draw = () => stage.draw(place, instruments)
  addEventListener('resize', draw); draw()
  Object.assign(window, { __inside: { ready: true, spent: timed ? stage.time(place) : undefined } })
}

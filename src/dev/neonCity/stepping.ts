// ?step=song|hammer: the page's clock stands still until a check asks for frames. Music features
// come from the offline analysis, so every run draws exactly the same pictures.
import { addAfterEffect } from '@react-three/fiber'
import type { MusicFeatureReader } from '../../audio/musicFeatures'
import { createFlashMeter } from './flashMeter'
import { analyse, hammering } from './offline'
import { SONG_RATE, songSamples } from './testSong'

const FPS = 60, BLOCK = 4
export function createStepping(kind: string, from: number) {
  const frames = kind === 'hammer' ? hammering(12, FPS) : analyse(songSamples(), SONG_RATE, FPS)
  let at = Math.min(frames.length - 1, Math.max(0, Math.round(from * FPS))), waiting = 0, moved = false
  let done: (() => void) | undefined, meter: ReturnType<typeof createFlashMeter> | undefined, copy: OffscreenCanvasRenderingContext2D | undefined
  const reader: MusicFeatureReader = { read: () => frames[at] }
  // Runs in the same task as the drawing, while the canvas still holds the picture. It is added with
  // the first step, so it comes after LandscapeCanvas has copied its antialiased picture there.
  let watching = false
  const watch = () => { if (watching) return; watching = true; addAfterEffect(() => {
    if (!moved) return
    moved = false
    const canvas = document.querySelector('canvas')
    if (meter && copy && canvas) { copy.drawImage(canvas, 0, 0, copy.canvas.width, copy.canvas.height); meter.add(copy.getImageData(0, 0, copy.canvas.width, copy.canvas.height).data) }
    if (!waiting) { done?.(); done = undefined }
  }) }
  return {
    reader,
    clock() {
      if (!waiting || at >= frames.length - 1) { waiting = 0; return { now: frames[at].updatedAtSeconds, delta: 0 } }
      waiting--; moved = true; at++
      return { now: frames[at].updatedAtSeconds, delta: 1 / FPS }
    },
    /** Draw this many frames, a sixtieth of a second apart. */
    step(count: number) { const left = Math.min(count, frames.length - 1 - at); if (left < 1) return Promise.resolve(); watch(); waiting = left; return new Promise<void>(r => { done = r }) },
    /** Start counting flashes in the pictures from here on. */
    measure() {
      const canvas = document.querySelector('canvas')!, width = canvas.clientWidth, height = canvas.clientHeight
      copy = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true })!; meter = createFlashMeter(width, height, BLOCK, FPS)
    },
    flashes: () => meter?.reports,
    get seconds() { return frames[at].updatedAtSeconds },
  }
}

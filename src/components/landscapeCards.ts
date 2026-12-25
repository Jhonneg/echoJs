import type { SceneId } from '../scenes/scene.ts'

// UI11: card pictures made by scripts/capture-landscape-cards.ts (640 × 360 WebP, each
// landscape at rest). Written out in full so Vite bundles and fingerprints each file.
export const landscapePictures: Record<SceneId, string> = {
  nocturne: new URL('../assets/landscapes/nocturne.webp', import.meta.url).href,
  bloom: new URL('../assets/landscapes/bloom.webp', import.meta.url).href,
  'lavender-peaks': new URL('../assets/landscapes/lavender-peaks.webp', import.meta.url).href,
  'crimson-horizon': new URL('../assets/landscapes/crimson-horizon.webp', import.meta.url).href,
  starsector: new URL('../assets/landscapes/starsector.webp', import.meta.url).href,
  redline: new URL('../assets/landscapes/redline.webp', import.meta.url).href,
  delirium: new URL('../assets/landscapes/delirium.webp', import.meta.url).href,
  transmission: new URL('../assets/landscapes/transmission.webp', import.meta.url).href,
}

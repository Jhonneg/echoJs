export type SceneId = 'bloom' | 'lavender-peaks' | 'crimson-horizon' | 'nocturne' | 'starsector' | 'redline'

export const sceneNames: Record<SceneId, string> = {
  nocturne: 'Nocturne',
  bloom: 'Bloom',
  'lavender-peaks': 'Lavender Peaks',
  'crimson-horizon': 'Crimson Horizon',
  redline: 'Redline',
  starsector: 'Starsector',
}

// Landscapes with a High graphics quality; the others render Standard when High is chosen.
export function supportsHighQuality(id: SceneId): boolean {
  return id === 'nocturne'
}

export type SceneId = 'bloom' | 'lavender-peaks' | 'crimson-horizon' | 'nocturne' | 'starsector' | 'redline' | 'delirium' | 'transmission'

export const sceneNames: Record<SceneId, string> = {
  nocturne: 'Nocturne',
  bloom: 'Bloom',
  'lavender-peaks': 'Lavender Peaks',
  'crimson-horizon': 'Crimson Horizon',
  redline: 'Redline',
  delirium: 'Delirium',
  transmission: 'Transmission',
  starsector: 'Starsector',
}

// Menu order. The landscape arrows and the 1–8 keys follow it.
export const sceneOrder: readonly SceneId[] = ['nocturne', 'bloom', 'lavender-peaks', 'crimson-horizon', 'starsector', 'redline', 'delirium', 'transmission']

// The previous (-1) or next (1) landscape in menu order, wrapping at either end.
export function stepScene(current: SceneId, step: 1 | -1): SceneId {
  const index = sceneOrder.indexOf(current)
  return sceneOrder[(index + step + sceneOrder.length) % sceneOrder.length]
}

// Landscapes with a High graphics quality; the others render Standard when High is chosen.
export function supportsHighQuality(id: SceneId): boolean {
  return id === 'nocturne'
}

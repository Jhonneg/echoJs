export type GraphicsQuality = 'standard' | 'low' | 'high'

// Stable values let Canvas update drawing resolution without remounting.
export const QUALITY_DPR: Record<GraphicsQuality, number | [number, number]> = {
  high: [1, 2],
  standard: [1, 1.5],
  low: 0.75,
}

// High is rolled out per landscape. A landscape without it renders Standard while the
// person's choice is kept, so returning to a landscape with High uses it again.
export function renderedQuality(selected: GraphicsQuality, supportsHigh: boolean): GraphicsQuality {
  return selected === 'high' && !supportsHigh ? 'standard' : selected
}

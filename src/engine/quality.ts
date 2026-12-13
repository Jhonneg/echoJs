export type GraphicsQuality = 'standard' | 'low' | 'high'

// Stable values let Canvas update drawing resolution without remounting.
export const QUALITY_DPR: Record<GraphicsQuality, number | [number, number]> = {
  high: [1, 2],
  standard: [1, 1.5],
  low: 0.75,
}

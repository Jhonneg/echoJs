import type { CSSProperties } from 'react'
import type { SceneId } from '../scenes/scene.ts'

// UI10: the controls take their colours from the landscape on screen. Bloom keeps the
// original colours. tests/controlPalette.test.ts holds every set to its contrast minimums.
export interface ControlPalette {
  text: string      // button labels, titles, focus ring
  body: string      // status and panel text
  label: string     // slider and time labels
  soft: string      // help text and the status line in Options
  faint: string     // Options section headings and the privacy note
  accent: string    // Share a tab, sliders, the edge of a problem message
  onAccent: string  // text on the accent
  border: string    // button edges
  surface: string   // button backgrounds
  line: string      // panel and player edges
  divider: string   // lines between Options sections
  panel: string     // panel, player and status backgrounds, drawn slightly see-through
}

export const controlPalettes: Record<SceneId, ControlPalette> = {
  bloom: {
    text: '#f6d5ec', body: '#eee5f0', label: '#d2c5da', soft: '#cfc0d6', faint: '#a99db6', accent: '#c69ab7',
    onAccent: '#171421', border: '#83718f', surface: '#29283c', line: '#65546f', divider: '#454056', panel: '#12131f',
  },
  // Pale lavender text and orchid petals on the plum of the flowers' shade.
  'lavender-peaks': {
    text: '#f1e6ff', body: '#f6efff', label: '#ddd0f2', soft: '#d5c8ee', faint: '#b8a9d8', accent: '#d9a2ea',
    onAccent: '#24163a', border: '#9486c2', surface: '#3b2f60', line: '#6a5a99', divider: '#4c3f78', panel: '#271e45',
  },
  // Rose title, crimson ridge light, burgundy shadow.
  'crimson-horizon': {
    text: '#f4c6d8', body: '#f6e4ec', label: '#e2c3d0', soft: '#dcbccb', faint: '#b897a8', accent: '#e0607f',
    onAccent: '#1a0710', border: '#8e5a6f', surface: '#2e1622', line: '#6a3a4e', divider: '#4a2636', panel: '#170a12',
  },
  // Moonlit lilac title, BIDU's neon cyan, indigo night.
  nocturne: {
    text: '#dcdcff', body: '#e9e9ff', label: '#ccccf0', soft: '#c2c3ea', faint: '#a2a3d2', accent: '#4fe0f5',
    onAccent: '#04121c', border: '#7674b8', surface: '#1e1d48', line: '#4b4a8c', divider: '#33326a', panel: '#0c0b26',
  },
  // Ice title, HUD cyan, deep space navy.
  starsector: {
    text: '#dcfaff', body: '#e9fbff', label: '#c2e3ea', soft: '#b8dce4', faint: '#8fb7c2', accent: '#7cfcff',
    onAccent: '#04121a', border: '#4f7f91', surface: '#112235', line: '#2f5466', divider: '#1f3a4a', panel: '#060b1a',
  },
  // Pale static, tube green, unlit plastic.
  'dead-air': {
    text: '#dfe9e6', body: '#e8efed', label: '#c6d3cf', soft: '#bccbc6', faint: '#94a6a0', accent: '#7fe0c0',
    onAccent: '#04130e', border: '#5f7a72', surface: '#18211f', line: '#3a4d48', divider: '#283632', panel: '#0a100f',
  },
  delirium: {
    text: '#ede3ff', body: '#f3eaff', label: '#dacbf7', soft: '#cbc3f0', faint: '#a7a0cf', accent: '#b7a6ff',
    onAccent: '#100b28', border: '#817ab5', surface: '#222042', line: '#534f85', divider: '#373454', panel: '#100e28',
  },
  // Warm white, sunset coral, dusk purple road.
  redline: {
    text: '#ffe6d2', body: '#fff1e6', label: '#f0d2c4', soft: '#e9c9bb', faint: '#c9a3a0', accent: '#ff7a52',
    onAccent: '#1c0b14', border: '#9a6175', surface: '#34203f', line: '#6f4560', divider: '#4c2f48', panel: '#1d1028',
  },
}

// CSS variables for the controls, read by index.css as --ui-<role>.
export function controlStyle(scene: SceneId): CSSProperties {
  const palette = controlPalettes[scene]
  return Object.fromEntries(Object.entries(palette).map(([role, value]) =>
    [`--ui-${role.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())}`, value])) as CSSProperties
}

// WCAG relative luminance and contrast ratio of two #rrggbb colours.
export function contrast(a: string, b: string): number {
  const luminance = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl
  }
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (high + 0.05) / (low + 0.05)
}

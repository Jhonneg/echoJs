import assert from 'node:assert/strict'
import { test } from 'node:test'
import { contrast, controlPalettes, controlStyle } from '../src/components/controlPalette.ts'
import { sceneOrder } from '../src/scenes/scene.ts'

test('UI10: every landscape has a control palette and Bloom keeps the original colours', () => {
  assert.deepEqual(Object.keys(controlPalettes).sort(), [...sceneOrder].sort())
  assert.deepEqual(controlPalettes.bloom, {
    text: '#f6d5ec', body: '#eee5f0', label: '#d2c5da', soft: '#cfc0d6', faint: '#a99db6', accent: '#c69ab7',
    onAccent: '#171421', border: '#83718f', surface: '#29283c', line: '#65546f', divider: '#454056', panel: '#12131f',
  })
  for (const palette of Object.values(controlPalettes)) for (const value of Object.values(palette)) assert.match(value, /^#[0-9a-f]{6}$/)
  const style = controlStyle('starsector') as Record<string, string>
  assert.equal(style['--ui-accent'], '#7cfcff'); assert.equal(style['--ui-on-accent'], '#04121a'); assert.equal(Object.keys(style).length, 12)
})

test('UI10: every palette meets the contrast minimums', () => {
  // Text 4.5 : 1; accents, focus ring and component edges 3 : 1 (WCAG 2.2 AA).
  const pairs = [
    ['text', 'surface', 4.5], ['text', 'panel', 4.5], ['body', 'panel', 4.5], ['label', 'panel', 4.5], ['label', 'surface', 4.5],
    ['soft', 'panel', 4.5], ['faint', 'panel', 4.5], ['onAccent', 'accent', 4.5],
    ['accent', 'panel', 3], ['accent', 'surface', 3], ['border', 'panel', 3],
  ] as const
  for (const [scene, palette] of Object.entries(controlPalettes))
    for (const [a, b, minimum] of pairs) {
      const ratio = contrast(palette[a], palette[b])
      assert.ok(ratio >= minimum, `${scene} ${a} on ${b}: ${ratio.toFixed(2)} < ${minimum}`)
    }
  assert.equal(contrast('#000000', '#ffffff').toFixed(1), '21.0')
})

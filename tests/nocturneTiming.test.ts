import assert from 'node:assert/strict'
import test from 'node:test'
import { createMusicAnalysis } from '../src/audio/music/analysis.ts'
import { NOCTURNE_ALL_OFF } from '../src/scenes/nocturne/lighting.ts'
import { createNocturneVisualState, updateNocturneVisualState } from '../src/scenes/nocturne/visualState.ts'

test('confirmed hits light the sign, panels and bridge together across tempos and frame rates', () => {
  for (const hz of [30, 60, 120]) for (const bpm of [90, 125, 155]) {
    const analysis = createMusicAnalysis()
    const state = createNocturneVisualState()
    const bins = new Float32Array(1024).fill(-Infinity)
    const sign: number[] = []
    const period = 60 / bpm
    const label = `${bpm} BPM at ${hz} Hz`
    let checkedFirstHit = false
    for (let frame = 0; frame < hz * (1 + 8 * period); frame++) {
      const now = frame / hz
      // A short, simultaneous low, mid and high burst through the real detector.
      const phase = ((now - 1) / period + 1e-7) % 1
      bins[4] = bins[15] = bins[250] = now >= 1 && phase * period < .105 ? -26 : -Infinity
      analysis.update(bins, 48000, 2048, now * 1000, true)
      updateNocturneVisualState(state, analysis.reader, 'audio', NOCTURNE_ALL_OFF, 1, false, 1 / hz, now)
      sign.push(state.channels.magentaMain.level)
      if (!checkedFirstHit && analysis.reader.read().events.length) {
        checkedFirstHit = true
        const groups = state.spatial.groups
        assert.ok(state.magenta.mainAccent > .25, label)
        assert.ok(groups.magentaSecondary.accents[0] > .15, label)
        assert.ok(groups.cyanWindows.accents[0] > .19, label)
        assert.ok(groups.cyanDetails.accents[0] > .13, label)
        assert.ok(state.bridge.levels[0] > .45 && state.violet.accents[0] > .3, label)
      }
    }
    assert.ok(checkedFirstHit, label)
    const hits = analysis.reader.read().events.filter(event => event.band === 'low')
    assert.equal(hits.length, 8, label)
    for (const hit of hits) {
      const start = Math.round(hit.timeSeconds * hz)
      const pulse = sign.slice(start, start + Math.ceil(.25 * hz))
      const peak = pulse.indexOf(Math.max(...pulse))
      const confirmed = Math.round(hit.emittedAtSeconds * hz) - start
      assert.ok(peak >= confirmed && peak <= confirmed + 1, label)
    }
  }
})

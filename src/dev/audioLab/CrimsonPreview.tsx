import { useState } from 'react'
import type { MusicFeatureReader } from '../../audio/musicFeatures'
import type { GraphicsQuality } from '../../engine/quality'
import CrimsonHorizonScene from '../../scenes/crimson-horizon/CrimsonHorizonScene'

export default function CrimsonPreview({ reader }: { reader: MusicFeatureReader }) {
  const [quality, setQuality] = useState<GraphicsQuality>('standard')
  const [reactivity, setReactivity] = useState(1)
  return <>
    <div className="crimson-preview-controls">
      <label>Quality <select id="crimson-quality" value={quality} onChange={event => setQuality(event.target.value as GraphicsQuality)}>
        <option value="high">High</option><option value="standard">Standard</option><option value="low">Low</option>
      </select></label>
      <label>Reactivity <input id="crimson-reactivity" type="range" min="0" max="1" step="0.01" value={reactivity} onChange={event => setReactivity(Number(event.target.value))} /></label>
    </div>
    <div id="crimson-viewport"><CrimsonHorizonScene musicFeatures={reader} reactivity={reactivity} quality={quality} /></div>
  </>
}

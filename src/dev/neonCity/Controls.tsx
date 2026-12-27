import { useState, useSyncExternalStore } from 'react'
import type { Sources } from './sources'

export function Controls({ sources, reactivity, onReactivity }: { sources: Sources, reactivity: number, onReactivity: (value: number) => void }) {
  const state = useSyncExternalStore(sources.watch, sources.read), [volume, setVolume] = useState(.5)
  const pausable = state.from === 'song' || state.from === 'file'
  return <details className="neon-controls" open>
    <summary>Music</summary>
    <div role="group" aria-label="Music for the test page">
      <button type="button" onClick={() => void sources.playSong()}>Play test song</button>
      <label className="neon-file">Open a file<input type="file" accept="audio/*" onChange={event => { const file = event.target.files?.[0]; event.target.value = ''; if (file) void sources.openFile(file) }} /></label>
      <button type="button" onClick={() => void sources.shareTab()}>Share a tab</button>
      <button type="button" disabled={!pausable} onClick={sources.toggle}>{state.playing || !pausable ? 'Pause' : 'Play'}</button>
      <button type="button" disabled={state.from === 'none'} onClick={() => sources.stop()}>Stop</button>
      <label>Volume<input type="range" name="volume" min="0" max="1" step=".01" value={volume} onChange={event => { const v = Number(event.target.value); setVolume(v); sources.setVolume(v) }} /></label>
      <label>Reactivity<input type="range" name="reactivity" min="0" max="1" step=".01" value={reactivity} onChange={event => onReactivity(Number(event.target.value))} /></label>
    </div>
    <p role="status">{state.message}</p>
  </details>
}

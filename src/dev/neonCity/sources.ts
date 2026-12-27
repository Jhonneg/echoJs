// Where the test page's music comes from: the generated song, a file, or a shared tab. All of it
// goes through the app's own adapters and analysis. Nothing is recorded, kept or sent anywhere.
import { createAnalysis } from '../../audio/analysis'
import { createLocalFile } from '../../audio/localFile'
import { createTabCapture } from '../../audio/tabCapture'
import { songFile } from './testSong'

export interface SourceState { from: 'none' | 'song' | 'file' | 'tab', playing: boolean, message: string }
export function createSources() {
  let state: SourceState = { from: 'none', playing: false, message: 'No music' }
  const watchers = new Set<() => void>()
  const set = (next: SourceState) => { state = next; watchers.forEach(tell => tell()) }
  const analysis = createAnalysis({ musicIntelligence: true })
  const isFile = () => state.from === 'song' || state.from === 'file'
  const local = createLocalFile(value => {
    if (!isFile()) return
    const failed = value.status === 'error' || value.status === 'empty'
    set({ from: failed ? 'none' : state.from, playing: value.status === 'playing', message: `${value.name ? `${value.name}: ` : ''}${value.message}` })
  }, analysis)
  const capture = createTabCapture(value => {
    if (state.from !== 'tab') return
    const on = value.status === 'connected' || value.status === 'connecting'
    set({ from: on ? 'tab' : 'none', playing: value.status === 'connected', message: value.message })
  }, analysis)
  function stop(message = 'Stopped') {
    set({ from: 'none', playing: false, message }) // first, so the adapters' own farewells are ignored
    capture.disconnect(); local.clear()
  }
  return {
    reader: analysis.musicFeatures!, stop,
    read: () => state, watch(tell: () => void) { watchers.add(tell); return () => { watchers.delete(tell) } },
    playSong() { stop(); set({ from: 'song', playing: false, message: 'Making the test song' }); local.select(songFile()); return local.play() },
    openFile(file: File) { stop(); set({ from: 'file', playing: false, message: 'Opening' }); local.select(file); return local.play() },
    // Nothing may be awaited before connect(): the browser only opens its picker straight from the click.
    shareTab() { stop(); set({ from: 'tab', playing: false, message: 'Choose a tab' }); return capture.connect() },
    toggle() { if (state.playing) local.pause(); else void local.play() },
    setVolume: local.setVolume,
    /** Seconds into the song or file. */
    position: () => isFile() ? local.position().time : null,
  }
}
export type Sources = ReturnType<typeof createSources>

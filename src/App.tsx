import type TransmissionSceneType from './scenes/transmission/TransmissionScene'
import type DeliriumSceneType from './scenes/delirium/DeliriumScene'
import type RedlineSceneType from './scenes/redline/RedlineScene'
import { paints } from './scenes/redline/paint'
import { NOCTURNE_ALL_ON, type NocturneLightingMode } from './scenes/nocturne/lighting'
// Bloom is the first landscape, so it stays in the main bundle; the others load on demand.
import BloomScene from './scenes/bloom/BloomScene'
import type NocturneSceneType from './scenes/nocturne/NocturneScene'
import type LavenderPeaksSceneType from './scenes/lavender-peaks/LavenderPeaksScene'
import type CrimsonHorizonSceneType from './scenes/crimson-horizon/CrimsonHorizonScene'
import type StarsectorSceneType from './scenes/starsector/StarsectorScene'
import { sceneNames, sceneOrder, stepScene, supportsHighQuality, type SceneId } from './scenes/scene'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { afterFirstDraw, renderHealth } from './engine/renderHealth'
import { LandscapeBoundary, SceneStatus } from './components/SceneStatus'
import { createLocalFile, probeAudioFile, type LocalFileState } from './audio/localFile'
import { createAnalysis } from './audio/analysis'
import { createTabCapture, type CaptureState } from './audio/tabCapture'
import { AudioControls } from './components/AudioControls'
import type { SwitchNotice } from './components/audioFeedback'
import { renderedQuality, type GraphicsQuality } from './engine/quality'

type LoadedScenes = {
  bloom: typeof BloomScene
  nocturne?: typeof NocturneSceneType
  'lavender-peaks'?: typeof LavenderPeaksSceneType
  'crimson-horizon'?: typeof CrimsonHorizonSceneType
  transmission?: typeof TransmissionSceneType
  delirium?: typeof DeliriumSceneType
  redline?: typeof RedlineSceneType
  starsector?: typeof StarsectorSceneType
}
type DeferredScene = Exclude<SceneId, 'bloom'>
const sceneLoaders: { [K in DeferredScene]: () => Promise<{ default: NonNullable<LoadedScenes[K]> }> } = {
  nocturne: () => import('./scenes/nocturne/NocturneScene'),
  'lavender-peaks': () => import('./scenes/lavender-peaks/LavenderPeaksScene'),
  'crimson-horizon': () => import('./scenes/crimson-horizon/CrimsonHorizonScene'),
  transmission: () => import('./scenes/transmission/TransmissionScene'),
  delirium: () => import('./scenes/delirium/DeliriumScene'),
  redline: () => import('./scenes/redline/RedlineScene'),
  starsector: () => import('./scenes/starsector/StarsectorScene'),
}

export default function App() {
  const [capture, setCapture] = useState<CaptureState>({
    status: 'disconnected', audioTracks: 0, message: 'Choose a permitted browser tab to share.',
  })
  const [local, setLocal] = useState<LocalFileState>({ status: 'empty', name: '', message: 'Select a permitted local audio file.' })
  const [source, setSource] = useState<'tab' | 'file'>('tab')
  const [bloomFloating, setBloomFloating] = useState(true)
  const reactivity = 1
  const [selectedQuality, setQuality] = useState<GraphicsQuality>('standard')
  const [nocturneLightingMode, setNocturneLightingMode] = useState<NocturneLightingMode>('audio')
  const [nocturneLighting, setNocturneLighting] = useState(NOCTURNE_ALL_ON)
  const [paint, setPaint] = useState<string>(paints[0][1])
  const [scene, setScene] = useState<SceneId>('bloom')
  const [loaded, setLoaded] = useState<LoadedScenes>({ bloom: BloomScene })
  // A landscape that is still loading or failed to load; the current one stays on screen.
  const [pending, setPending] = useState<{ id: DeferredScene, status: 'loading' | 'error' } | null>(null)
  const sceneToken = useRef(0)
  // Bumped to rebuild the landscape (and its canvas) after a crash or a lost context.
  const [attempt, setAttempt] = useState(0)
  const graphics = useSyncExternalStore(renderHealth.subscribe, renderHealth.get)
  const requestScene = (id: SceneId) => {
    const token = ++sceneToken.current
    if (id === 'bloom' || loaded[id]) {
      setPending(null)
      setScene(id)
      return
    }
    setPending({ id, status: 'loading' })
    sceneLoaders[id]().then((module) => {
      setLoaded((current) => ({ ...current, [id]: module.default }))
      if (token !== sceneToken.current) return
      setPending(null)
      setScene(id)
    }, () => {
      if (token === sceneToken.current) setPending({ id, status: 'error' })
    })
  }
  // Once the first landscape is up, fetch the others while the browser is idle so a later
  // switch is immediate. Failures are ignored here and retried on demand.
  useEffect(() => {
    let cancelled = false
    const preload = () => {
      for (const id of Object.keys(sceneLoaders) as DeferredScene[]) {
        sceneLoaders[id]().then((module) => {
          if (!cancelled) setLoaded((current) => current[id] ? current : { ...current, [id]: module.default })
        }, () => {})
      }
    }
    // The page goes idle while the first canvas is still being set up, so wait until a
    // landscape has actually drawn before asking for idle time.
    let idle: number | undefined, timer: number | undefined
    const stopWaiting = afterFirstDraw(() => {
      if (cancelled) return
      if (window.requestIdleCallback) idle = window.requestIdleCallback(preload, { timeout: 4000 })
      else timer = window.setTimeout(preload, 1000)
    })
    return () => {
      cancelled = true
      stopWaiting()
      if (idle !== undefined) window.cancelIdleCallback(idle)
      if (timer !== undefined) clearTimeout(timer)
    }
  }, [])
  // Fullscreen covers the landscape only; CSS hides the menu while it is active.
  const experience = useRef<HTMLElement>(null)
  const canFullscreen = Boolean(document.fullscreenEnabled && typeof HTMLElement.prototype.requestFullscreen === 'function')
  const toggleFullscreen = () => {
    const element = experience.current
    if (!element || !canFullscreen) return
    const change = document.fullscreenElement ? document.exitFullscreen() : element.requestFullscreen()
    // The browser can refuse, for example without a user gesture; the menu then stays as it is.
    change.catch(() => {})
  }
  const [volume, setVolume] = useState(0.5)
  const localController = useRef<ReturnType<typeof createLocalFile> | null>(null)
  const [analysis] = useState(() => createAnalysis({ musicIntelligence: true }))
  const controller = useRef<ReturnType<typeof createTabCapture> | null>(null)
  // Each Share/Open request takes a token; a slower earlier request must not undo a later one.
  const switchToken = useRef(0)
  // A notice describes the source state it was written for and is discarded once that state
  // changes, so returning to the same state (pause, then play) cannot bring it back.
  const [notice, setNotice] = useState<SwitchNotice & { key: string } | null>(null)
  const sourceKey = `${source}|${capture.status}|${local.status}`
  if (notice && notice.key !== sourceKey) setNotice(null)
  // A file released for a pending share, put back if sharing does not connect.
  const pendingRestore = useRef<{ token: number, file: File, time: number } | null>(null)
  const restoreFile = (token: number, reason: string) => {
    const saved = pendingRestore.current
    if (!saved || saved.token !== token || token !== switchToken.current) return
    pendingRestore.current = null
    setSource('file')
    localController.current?.select(saved.file, { time: saved.time,
      message: `${reason} ${saved.file.name} is loaded again. Press Play to continue.` })
  }
  useEffect(() => {
    const active = createTabCapture(setCapture, analysis)
    controller.current = active
    const file = createLocalFile(setLocal, analysis)
    localController.current = file
    return () => {
      active.dispose()
      file.dispose()
      localController.current = null
      controller.current = null
    }
  }, [analysis])
  // F toggles fullscreen; ← / → step through landscapes and 1–8 jump to one; Space plays or
  // pauses a local file. All work in fullscreen.
  // Ignored in form fields (sliders and menus use these keys), with modifiers and on auto-repeat.
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return
      const target = event.target
      if (target instanceof HTMLElement && (target.isContentEditable || target.matches('input, select, textarea'))) return
      // Space plays or pauses a local file, but not where Space already presses a control.
      if (event.key === ' ') {
        if (target instanceof Element && target.closest('button, summary, a, label, [role="button"]')) return
        if (source !== 'file' || local.status === 'empty' || local.status === 'error') return
        event.preventDefault()
        if (local.status === 'playing') localController.current?.pause()
        else void localController.current?.play()
        return
      }
      if (event.key === 'f' || event.key === 'F') {
        if (!canFullscreen) return
        event.preventDefault()
        toggleFullscreen()
        return
      }
      // Step from the landscape last asked for, even while it is still loading.
      const current = pending?.id ?? scene
      const next = event.key === 'ArrowRight' ? stepScene(current, 1)
        : event.key === 'ArrowLeft' ? stepScene(current, -1)
          : /^[1-9]$/.test(event.key) ? sceneOrder[Number(event.key) - 1] : undefined
      if (!next) return
      event.preventDefault()
      if (next !== current) requestScene(next)
    }
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  })

  // The selection is kept across landscapes; Options says when this one renders Standard instead.
  const quality = renderedQuality(selectedQuality, supportsHighQuality(scene))
  const { nocturne: NocturneScene, 'lavender-peaks': LavenderPeaksScene, 'crimson-horizon': CrimsonHorizonScene, starsector: StarsectorScene, redline: RedlineScene, delirium: DeliriumScene, transmission: TransmissionScene } = loaded

  return (
    <>
      <main className="experience" ref={experience}>
        <h1 className="sr-only">{sceneNames[scene]} — music visualizer</h1>
        <LandscapeBoundary key={`${scene}:${attempt}`} name={sceneNames[scene]} onRestart={() => setAttempt((n) => n + 1)}>
        {scene === 'bloom'
          ? <BloomScene playing={source === 'file' ? local.status === 'playing' : capture.status === 'connected' && bloomFloating} musicFeatures={analysis.musicFeatures!} onRenderTime={analysis.recordRenderTime} reactivity={reactivity} quality={quality} />
          : scene === 'lavender-peaks'
            ? LavenderPeaksScene && <LavenderPeaksScene quality={quality} musicFeatures={analysis.musicFeatures!} reactivity={reactivity} />
            : scene === 'transmission'
              ? TransmissionScene && <TransmissionScene quality={quality} musicFeatures={analysis.musicFeatures!} />
            : scene === 'delirium'
              ? DeliriumScene && <DeliriumScene quality={quality} musicFeatures={analysis.musicFeatures!} reactivity={reactivity} />
            : scene === 'redline'
              ? RedlineScene && <RedlineScene paint={paint} quality={quality} musicFeatures={analysis.musicFeatures!} reactivity={reactivity} />
            : scene === 'starsector'
              ? StarsectorScene && <StarsectorScene musicFeatures={analysis.musicFeatures!} quality={quality} reactivity={reactivity} />
              : scene === 'nocturne'
                ? NocturneScene && <NocturneScene musicFeatures={analysis.musicFeatures!} quality={quality} lighting={nocturneLighting} lightingMode={nocturneLightingMode} reactivity={reactivity} />
                : CrimsonHorizonScene && <CrimsonHorizonScene pilot={analysis.musicFeatures ? { reader: analysis.musicFeatures, profile: 'candidate' } : undefined} quality={quality} signal={analysis.signal} reactivity={reactivity} />}
        </LandscapeBoundary>
        <SceneStatus pending={pending && { name: sceneNames[pending.id], status: pending.status }}
          graphicsLost={graphics.status === 'lost'} lossEpisode={graphics.episode} sceneName={sceneNames[scene]}
          onRetryLoad={() => { if (pending) requestScene(pending.id) }}
          onDismissLoad={() => { sceneToken.current++; setPending(null) }}
          onRestart={() => setAttempt((n) => n + 1)} />
        <AudioControls paint={paint} onPaint={setPaint} bloomFloating={bloomFloating} onBloomFloating={setBloomFloating} source={source} capture={capture} local={local} analysis={analysis}
          scene={scene} requestedScene={pending?.id ?? null} onScene={requestScene}
          nocturneLightingMode={nocturneLightingMode} onNocturneLightingMode={setNocturneLightingMode}
          nocturneLighting={nocturneLighting} onNocturneLighting={setNocturneLighting}
          volume={volume}
          notice={notice} onCloseNotice={() => setNotice(null)}
          quality={selectedQuality} onQuality={setQuality}
          onShare={() => {
            const token = ++switchToken.current
            setNotice(null)
            setBloomFloating(true)
            // Analysis can only own one input, so the file is released before the picker opens.
            // If sharing does not connect, the same file is reloaded at the same position.
            const saved = source === 'file' ? localController.current?.snapshot() : null
            pendingRestore.current = saved ? { token, ...saved } : null
            if (source === 'file') localController.current?.clear()
            setSource('tab')
            void controller.current?.connect().then((result) => {
              if (result.status === 'connected') pendingRestore.current = null
              else restoreFile(token, result.message)
            })
          }}
          onFile={(selected) => {
            const token = ++switchToken.current
            pendingRestore.current = null
            const active = source === 'tab' ? capture.status === 'connected' : local.status !== 'empty' && local.status !== 'error'
            const replace = () => {
              setNotice(null)
              controller.current?.disconnect()
              setSource('file')
              localController.current?.select(selected)
            }
            if (!active) return replace()
            // Keep the working source until the browser confirms it can open the new file.
            const current = source === 'tab' ? 'your shared tab is still connected' : `${local.name} is still loaded`
            setNotice({ text: `Opening ${selected.name}…`, tone: 'neutral', key: sourceKey })
            void probeAudioFile(selected).then((ok) => {
              if (token !== switchToken.current) return
              if (ok) return replace()
              setNotice({ tone: 'error', key: sourceKey,
                text: `${selected.name} could not be played, so ${current}. Choose a browser-supported file, such as WAV or MP3, to switch.` })
            })
          }}
          onDisconnect={() => {
            setNotice(null)
            if (source === 'file') localController.current?.clear()
            else {
              // Cancelling ECHO's request does not close the browser picker, so restore now.
              const cancelling = capture.status === 'connecting'
              controller.current?.disconnect()
              if (cancelling) restoreFile(switchToken.current, 'Tab sharing was cancelled.')
            }
          }}
          onPlay={() => { void localController.current?.play() }}
          onPause={() => localController.current?.pause()}
          onVolume={(value) => { setVolume(value); localController.current?.setVolume(value) }}
          position={() => localController.current?.position() ?? { time: 0, duration: NaN }}
          onSeek={(seconds) => localController.current?.seek(seconds)}
          onFullscreen={canFullscreen ? toggleFullscreen : undefined} />
      </main>

    </>
  )
}

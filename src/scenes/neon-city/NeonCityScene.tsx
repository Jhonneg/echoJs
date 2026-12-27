import { use, useCallback, useEffect, useMemo, useRef, useSyncExternalStore, type RefObject } from 'react'
import { useFrame, useLoader, useThree } from '@react-three/fiber'
import { PerspectiveCamera } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { LandscapeCanvas } from '../../engine/LandscapeCanvas'
import type { MusicFeatureReader } from '../../audio/musicFeatures'
import type { GraphicsQuality } from '../../engine/quality'
import { signsReady } from './adArt'
import { createCity } from './city'
import { createFrame } from './frame'
import { createCityMusic, updateCityMusic, type CityMusic } from './music'
import { followMouse } from './view'
import signsFile from './signs.woff2'
import './neon-city.css'

const motion = matchMedia('(prefers-reduced-motion: reduce)')
const subscribe = (change: () => void) => { motion.addEventListener('change', change); return () => motion.removeEventListener('change', change) }
const files = ['city', 'figure'].map(name => `${import.meta.env.BASE_URL}models/nocturne-city/${name}.glb`)
const dragonFile = `${import.meta.env.BASE_URL}models/nocturne-city/dragon.glb`
let signs: Promise<void> | undefined
const STILL_AT = 2.1 // the moment shown with reduced motion

interface CityProps {
  quality: GraphicsQuality, still: boolean, mouse: RefObject<{ x: number, y: number }>, musicFeatures?: MusicFeatureReader, reactivity?: number, onDrawn?: () => void
  /** Hold one moment, in seconds. */
  at?: number
  /** For checks: time supplied by the page instead of the browser. */
  clock?: () => { now: number, delta: number }
  onMusic?: (music: CityMusic) => void
  onLoaded?: () => void
  /** The dragon can fly, or never will with reduced motion. */
  onDragon?: () => void
}
function City({ quality, still, mouse, at, musicFeatures, reactivity = 1, clock, onDrawn, onMusic, onLoaded, onDragon }: CityProps) {
  signs ??= signsReady(signsFile)
  const [model, person] = useLoader(GLTFLoader, files)
  use(signs)
  const invalidate = useThree(state => state.invalidate)
  const city = useMemo(() => createCity(model.scene, person.scene, quality), [model, person, quality])
  const frame = useMemo(() => createFrame(quality), [quality])
  useEffect(() => () => city.dispose(), [city])
  useEffect(() => onLoaded?.(), [onLoaded])
  // The dragon comes after the city, so nobody waits for it. Without it the city still works.
  useEffect(() => {
    if (still) { onDragon?.(); return }
    let left = false
    new GLTFLoader().loadAsync(dragonFile).then(file => { if (!left) { city.welcome(file.scene); onDragon?.() } }).catch(() => { if (!left) console.warn('Nocturne: the dragon stays asleep, its model did not load') })
    return () => { left = true }
  }, [city, still, onDragon])
  useEffect(() => () => frame.dispose(), [frame])
  const time = useRef(STILL_AT), drawn = useRef(0), music = useRef<CityMusic>(null), lean = useRef({ x: 0, y: 0 })
  useEffect(() => invalidate(), [city, frame, still, invalidate])
  // This draws the picture itself: a positive priority takes over from the default renderer.
  useFrame(({ gl, scene, camera, size, viewport }, delta) => {
    const width = Math.max(1, Math.round(size.width * viewport.dpr)), height = Math.max(1, Math.round(size.height * viewport.dpr))
    if (still) lean.current.x = lean.current.y = 0
    else followMouse(lean.current, mouse.current, delta)
    if (camera instanceof PerspectiveCamera) { city.fit(camera, width, height); city.lean(camera, lean.current) }
    frame.resize(width, height)
    const beat = clock?.() ?? { now: performance.now() / 1000, delta }, song = music.current ??= createCityMusic()
    if (!still) time.current += Math.min(.1, beat.delta)
    if (musicFeatures) updateCityMusic(song, musicFeatures.read(), beat.now, beat.delta, reactivity, still)
    const moment = at ?? (still ? STILL_AT : time.current)
    city.rest(moment, still, frame.blurred); city.play(song, moment, still)
    onMusic?.(song)
    frame.draw(gl, scene, camera)
    if (++drawn.current === 2) onDrawn?.()
    if (drawn.current < 2) invalidate()
  }, 1)
  return <primitive object={city.group} dispose={null} />
}

export default function NeonCityScene(props: Omit<CityProps, 'still' | 'mouse'>) {
  const { quality, reactivity = 1, musicFeatures } = props
  const still = useSyncExternalStore(subscribe, () => motion.matches, () => true)
  // The loader remembers a failed download, so forget it when leaving; Restart then asks again.
  const loaded = useRef(false), onLoaded = useCallback(() => { loaded.current = true }, [])
  useEffect(() => () => { if (!loaded.current) useLoader.clear(GLTFLoader, files) }, [])
  // Listen on the window, so the view also follows the mouse over the menu.
  const mouse = useRef({ x: 0, y: 0 })
  useEffect(() => {
    const centre = () => { mouse.current.x = mouse.current.y = 0 }
    const move = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return
      mouse.current.x = event.clientX / innerWidth * 2 - 1; mouse.current.y = 1 - event.clientY / innerHeight * 2
    }
    addEventListener('pointermove', move); addEventListener('blur', centre); document.documentElement.addEventListener('pointerleave', centre)
    return () => { removeEventListener('pointermove', move); removeEventListener('blur', centre); document.documentElement.removeEventListener('pointerleave', centre) }
  }, [])
  return <section className="neon-city-stage" aria-label="Nocturne: a neon city in the rain, seen from a rooftop">
    <LandscapeCanvas cameraTilt={false} reactivity={reactivity} reducedMotion={still} quality={quality} projection="perspective" frameloop={still && !musicFeatures ? 'demand' : 'always'}
      fallback={<p className="neon-city-fallback">Nocturne needs WebGL. Audio still works.</p>}>
      <City {...props} mouse={mouse} still={still} onLoaded={onLoaded} />
    </LandscapeCanvas>
    <div className="neon-city-brand" aria-hidden="true">Nocturne</div>
  </section>
}

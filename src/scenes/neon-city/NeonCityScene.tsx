import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react'
import { useFrame, useLoader, useThree } from '@react-three/fiber'
import { PerspectiveCamera } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { LandscapeCanvas } from '../../engine/LandscapeCanvas'
import type { MusicFeatureReader } from '../../audio/musicFeatures'
import type { GraphicsQuality } from '../../engine/quality'
import { createCity } from './city'
import { createFrame } from './frame'
import { createCityMusic, updateCityMusic, type CityMusic } from './music'
import './neon-city.css'

const motion = matchMedia('(prefers-reduced-motion: reduce)')
const subscribe = (change: () => void) => { motion.addEventListener('change', change); return () => motion.removeEventListener('change', change) }
const folder = `${import.meta.env.BASE_URL}models/`
const files = [`${folder}nocturne-city/city.glb`, `${folder}nocturne/figure.glb`]
const STILL_AT = 2.1 // the moment shown with reduced motion

interface CityProps {
  quality: GraphicsQuality, still: boolean, musicFeatures?: MusicFeatureReader, reactivity?: number, onDrawn?: () => void
  /** Hold one moment, in seconds. */
  at?: number
  /** For checks: time supplied by the page instead of the browser. */
  clock?: () => { now: number, delta: number }
  onMusic?: (music: CityMusic) => void
}
function City({ quality, still, at, musicFeatures, reactivity = 1, clock, onDrawn, onMusic }: CityProps) {
  const [model, person] = useLoader(GLTFLoader, files)
  const invalidate = useThree(state => state.invalidate)
  const city = useMemo(() => createCity(model.scene, person.scene, quality), [model, person, quality])
  const frame = useMemo(() => createFrame(quality), [quality])
  useEffect(() => () => city.dispose(), [city])
  useEffect(() => () => frame.dispose(), [frame])
  const time = useRef(STILL_AT), drawn = useRef(0), music = useRef<CityMusic>(null)
  useEffect(() => invalidate(), [city, frame, still, invalidate])
  // This draws the picture itself: a positive priority takes over from the default renderer.
  useFrame(({ gl, scene, camera, size, viewport }, delta) => {
    const width = Math.max(1, Math.round(size.width * viewport.dpr)), height = Math.max(1, Math.round(size.height * viewport.dpr))
    if (camera instanceof PerspectiveCamera) city.fit(camera, width, height)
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

export default function NeonCityScene(props: Omit<CityProps, 'still'>) {
  const { quality, reactivity = 1, musicFeatures } = props
  const still = useSyncExternalStore(subscribe, () => motion.matches, () => true)
  return <section className="neon-city-stage" aria-label="Nocturne: a neon city in the rain, seen from a rooftop">
    <LandscapeCanvas cameraTilt={false} reactivity={reactivity} reducedMotion={still} quality={quality} projection="perspective" frameloop={still && !musicFeatures ? 'demand' : 'always'}
      fallback={<p className="neon-city-fallback">Nocturne needs WebGL. Audio still works.</p>}>
      <City {...props} still={still} />
    </LandscapeCanvas>
  </section>
}

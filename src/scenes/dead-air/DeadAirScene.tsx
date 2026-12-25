import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type RefObject } from 'react'
import { useFrame, useLoader, useThree } from '@react-three/fiber'
import { Mesh, PerspectiveCamera, TextureLoader } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { LandscapeCanvas } from '../../engine/LandscapeCanvas'
import type { GraphicsQuality } from '../../engine/quality'
import type { MusicFeatureReader } from '../../audio/musicFeatures'
import { eyeRest, screenArea, screenBox, shapeFor, type Shape } from './frame'
import { createRoomView, dustCloud, far, near } from './roomView'
import { createSignal, pressTelevision, updateSignal } from './signal'
import './dead-air.css'

const motion = matchMedia('(prefers-reduced-motion: reduce)')
function subscribe(change: () => void) {
  motion.addEventListener('change', change)
  return () => motion.removeEventListener('change', change)
}

const folder = `${import.meta.env.BASE_URL}models/dead-air/`
const lights = ['tint', 'share', 'street', 'lamps'] as const
const eyeNames = ['middle', 'left', 'right'] as const
const pictures = (shape: Shape) => lights.flatMap(light => eyeNames.map(eye => `${folder}${shape}-${eye}-${light}.webp`))

interface MusicProps { quality: GraphicsQuality, musicFeatures: MusicFeatureReader, reactivity: number }
type RoomProps = MusicProps & { still: boolean, presses: number, aim: RefObject<{ x: number, y: number }> }

function Room({ still, quality, musicFeatures, reactivity, presses, aim }: RoomProps) {
  const { width, height } = useThree(state => state.size)
  const gl = useThree(state => state.gl), invalidate = useThree(state => state.invalidate)
  const aspect = width / height, shape = shapeFor(aspect)
  const model = useLoader(GLTFLoader, `${folder}room.glb`)
  const room = (model.nodes.Room as Mesh).geometry, glass = (model.nodes.Screen as Mesh).geometry
  const textures = useLoader(TextureLoader, pictures(shape))
  const low = quality === 'low'
  const view = useMemo(() => createRoomView(), [])
  useEffect(() => () => view.dispose(), [view])
  useLayoutEffect(() => view.hang(gl, shape, textures, [room, glass], invalidate), [view, gl, shape, textures, room, glass, invalidate])
  useEffect(() => view.warmUp(gl), [view, gl])
  const signal = useRef<ReturnType<typeof createSignal>>(null), pressed = useRef(presses)
  useEffect(() => invalidate(), [presses, still, invalidate])
  const dust = useMemo(() => dustCloud(low ? 90 : 220), [low])
  useEffect(() => () => dust.dispose(), [dust])
  useFrame(({ camera, gl }, delta) => {
    const s = signal.current ??= createSignal(Math.floor(Math.random() * 12))
    updateSignal(s, musicFeatures.read(), performance.now() / 1000, delta, reactivity, still)
    for (; pressed.current < presses; pressed.current++) pressTelevision(s)
    view.show(gl, s, delta, low ? 2 : 1, still)
    if (camera instanceof PerspectiveCamera) view.step(gl, camera, aim.current, delta, aspect, still)
  })

  return <>
    <mesh geometry={room} material={view.materials.room} frustumCulled={false} />
    <mesh geometry={glass} material={view.materials.screen} frustumCulled={false} />
    <mesh material={view.materials.haze} position={[0, screenArea.middle, .1]} renderOrder={2}>
      <planeGeometry args={[4.4, 4]} />
    </mesh>
    <points geometry={dust} material={view.materials.dust} renderOrder={3} frustumCulled={false} />
  </>
}

const percent = (v: number) => `${(v * 100).toFixed(3)}%`

export default function DeadAirScene({ quality, musicFeatures, reactivity }: MusicProps) {
  const still = useSyncExternalStore(subscribe, () => motion.matches, () => true)
  const [presses, setPresses] = useState(0)
  const aim = useRef({ x: 0, y: 0 }), stage = useRef<HTMLElement>(null)
  const [aspect, setAspect] = useState(16 / 9)
  const center = () => { aim.current.x = aim.current.y = 0 }
  useLayoutEffect(() => {
    if (still) center()
    window.addEventListener('blur', center)
    return () => window.removeEventListener('blur', center)
  }, [still])
  useLayoutEffect(() => {
    const element = stage.current!
    const watch = new ResizeObserver(() => { if (element.clientHeight) setAspect(element.clientWidth / element.clientHeight) })
    watch.observe(element)
    return () => watch.disconnect()
  }, [])
  const box = screenBox(aspect)
  return <section className="dead-air-stage" ref={stage} aria-label="Dead Air, a television in a dark room. What it shows follows the music."
    onPointerLeave={center} onPointerCancel={center}
    onPointerMove={event => {
      if (still || event.pointerType !== 'mouse') return
      const bounds = event.currentTarget.getBoundingClientRect()
      aim.current.x = 2 * (event.clientX - bounds.left) / bounds.width - 1
      aim.current.y = 1 - 2 * (event.clientY - bounds.top) / bounds.height
    }}>
    <LandscapeCanvas cameraTilt={false} reactivity={reactivity} reducedMotion={still} quality={quality}
      projection="perspective" camera={{ position: [eyeRest.x, eyeRest.y, eyeRest.z], near, far }} frameloop={still ? 'demand' : 'always'}
      fallback={<p className="dead-air-fallback">Dead Air needs WebGL. Audio still works.</p>}>
      <Room still={still} quality={quality} musicFeatures={musicFeatures} reactivity={reactivity} presses={presses} aim={aim} />
    </LandscapeCanvas>
    <button type="button" className="dead-air-screen" aria-label="Change the channel" title="Change the channel" onClick={() => setPresses(n => n + 1)}
      style={{ left: percent(box.left), top: percent(box.top), width: percent(box.width), height: percent(box.height) }} />
    <div className="dead-air-brand" aria-hidden="true">Dead Air</div>
  </section>
}

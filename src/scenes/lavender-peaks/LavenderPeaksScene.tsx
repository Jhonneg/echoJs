import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react'
import { useFrame, useLoader, useThree } from '@react-three/fiber'
import { DoubleSide, FileLoader, SRGBColorSpace, TextureLoader, Vector2, Vector3, Vector4 } from 'three'
import { LandscapeCanvas } from '../../engine/LandscapeCanvas'
import type { GraphicsQuality } from '../../engine/quality'
import { meadowGeometry, moonFrame, rangeGeometry, windflowerFrame } from './windflowerGeometry'
import * as shader from './windflowerShaders'
import type { MusicFeatureReader } from '../../audio/musicFeatures'
import { createLavenderResponse, updateLavenderResponse } from './response'
import { advanceWindflowerMotion, createWindflowerMotion } from './windflowerMotion'
import { moonVisibility } from './moonlight'
import { createWindflowerResponse, updateWindflowerResponse } from './windflowerResponse'
import './lavender-peaks.css'

const path = import.meta.env.BASE_URL + 'models/windflower/'
const textures = ['sky', 'valley', 'meadow'].map(file => path + file + '.webp')
class BinaryLoader extends FileLoader<ArrayBuffer> {
  override responseType = 'arraybuffer'
}

const query = '(prefers-reduced-motion: reduce)'
function subscribe(change: () => void) {
  const media = window.matchMedia(query)
  media.addEventListener('change', change)
  return () => media.removeEventListener('change', change)
}
function reducedMotion() { return window.matchMedia(query).matches }

type Props = { musicFeatures: MusicFeatureReader, reactivity: number, quality: GraphicsQuality }

function Ridge({ quality, reduced, musicFeatures, reactivity, pointer }: Props & { reduced: boolean, pointer: Vector2 }) {
  const low = quality === 'low'
  const response = useRef(createLavenderResponse())
  const field = useMemo(() => createWindflowerResponse(), [])
  const [sky, valley, meadow] = useLoader(TextureLoader, textures)
  const [ranges, flowers] = useLoader(BinaryLoader, [path+'ranges.bin', path+'flowers.bin'])
  const terrain = useMemo(() => rangeGeometry(ranges), [ranges])
  const { plants, fireflies } = useMemo(() => meadowGeometry(flowers), [flowers])
  const { width, height } = useThree(state => state.size)
  const dpr = useThree(state => state.viewport.dpr)
  const motion = useMemo(() => createWindflowerMotion(), [])
  // Fiber copies uniform wrappers. Share the underlying vectors across materials.
  const phases = useMemo(() => new Vector4(), [])
  const aurora = useMemo(() => new Vector2(), [])
  const aim = useMemo(() => new Vector2(), [])
  const weather = useMemo(() => new Vector2(), [])
  const movement = useMemo(() => new Vector2(), [])
  const halo = useMemo(() => new Vector2(), [])
  const look = useMemo(() => new Vector2(), [])
  const accents = useMemo(() => new Vector4(), [])
  const light = useMemo(() => new Vector4(), [])
  const uniforms = useMemo(() => {
    for (const texture of [sky, valley, meadow]) texture.colorSpace = SRGBColorSpace
    const frame = new Vector4(...windflowerFrame(width / height))
    return {
      frame: { value: frame }, phases: { value: phases }, aurora: { value: aurora },
      pixels: { value: height * dpr / 600 },
      weather: { value: weather }, movement: { value: movement }, accents: { value: accents }, look: { value: look },
      moon: { value: new Vector3(...moonFrame) }, light: { value: light }, halo: { value: halo },
      sky: { value: sky }, valley: { value: valley }, meadow: { value: meadow },
    }
  }, [accents, phases, aurora, weather, movement, look, width, height, dpr, light, halo, sky, valley, meadow])
  useFrame((_, delta) => {
    updateLavenderResponse(response.current, musicFeatures, delta, performance.now() / 1000, reactivity, reduced)
    updateWindflowerResponse(field, response.current, delta, reactivity, reduced)
    const { build, opening, valley, meadow } = response.current.light
    const visible = moonVisibility(opening)
    const valleyLight = valley * visible
    const meadowLight = meadow * visible
    light.set(build, opening, valleyLight, meadowLight)
    // The moon no longer pulses with the bass (LP-M1); only the travelling wave remains.
    halo.set(0, response.current.light.wave)
    // The plant shader uses clusters and waves for unlit movement only.
    // The plant shader lights petal edges with the pulse in .w, scaled by meadow light.
    accents.set(field.horizon * valleyLight, field.silver * valleyLight, field.clusters, field.silver)
    weather.set(field.mist, field.fireflyLift * meadowLight)
    movement.set(field.surge, field.push)
    advanceWindflowerMotion(motion, delta, field.mist, reduced, field.surge)
    phases.set(motion.clouds, motion.fog, motion.wind, motion.flies)
    aurora.set(motion.curtain, motion.energy)
    if (reduced) aim.set(0, 0)
    else aim.lerp(pointer, 1 - Math.exp(-6 * Math.min(delta, .05)))
    look.set(aim.x + motion.driftX, aim.y + motion.driftY)
  })
  useEffect(() => () => {
    terrain.dispose()
    fireflies.dispose()
    for (const plant of plants) plant.geometry.dispose()
    // Only the decoded sources stay cached for subsequent visits.
    for (const texture of [sky, valley, meadow]) texture.dispose()
  }, [terrain, fireflies, plants, sky, valley, meadow])

  return <>
    <mesh frustumCulled={false} renderOrder={0}>
      <planeGeometry />
      <shaderMaterial uniforms={uniforms} vertexShader={shader.plateVertex} fragmentShader={shader.skyFragment}
        depthWrite={false} toneMapped={false} />
    </mesh>
    <mesh geometry={terrain} frustumCulled={false} renderOrder={1}>
      <shaderMaterial uniforms={uniforms} vertexShader={shader.valleyVertex} fragmentShader={shader.valleyFragment}
        side={DoubleSide} transparent forceSinglePass toneMapped={false} />
    </mesh>
    <mesh frustumCulled={false} renderOrder={2}>
      <planeGeometry />
      <shaderMaterial uniforms={uniforms} vertexShader={shader.plateVertex} fragmentShader={shader.meadowFragment}
        transparent depthTest={false} depthWrite={false} toneMapped={false} />
    </mesh>
    {plants.map(({ geometry, count, name, bend, lag }) =>
      <mesh key={name} geometry={geometry} frustumCulled={false} renderOrder={3}
        geometry-instanceCount={low && name === 'Grass' ? Math.floor(count*.55) : count}>
        <shaderMaterial uniforms={{ ...uniforms, lavender: { value: ['Lavender', 'Crowns', 'Drifts'].includes(name) ? 1 : 0 },
          gusts: { value: field.wave }, bend: { value: bend }, lag: { value: lag } }}
          vertexShader={shader.plantsVertex} fragmentShader={shader.plantsFragment}
          transparent side={DoubleSide} forceSinglePass toneMapped={false} />
      </mesh>)}
    {/* Submit once after the last layer. On multisampled ANGLE/OpenGL the
        meadow can otherwise disappear for a frame. flush doesn't wait for the GPU. */}
    <points geometry={fireflies} frustumCulled={false} renderOrder={4}
      onAfterRender={renderer => renderer.getContext().flush()}>
      <shaderMaterial uniforms={uniforms}
        vertexShader={shader.fireflyVertex} fragmentShader={shader.fireflyFragment}
        transparent depthWrite={false} toneMapped={false} />
    </points>
  </>
}

export default function LavenderPeaksScene(props: Props) {
  const reduced = useSyncExternalStore(subscribe, reducedMotion, () => true)
  const pointer = useMemo(() => new Vector2(), [])
  useEffect(() => {
    const reset = () => pointer.set(0, 0)
    reset()
    window.addEventListener('blur', reset)
    return () => window.removeEventListener('blur', reset)
  }, [pointer, reduced])
  return <section className="lavender-stage" aria-label="Lavender Peaks, lavender above a misty valley at night"
    onPointerLeave={() => pointer.set(0, 0)}
    onPointerMove={event => {
      if (reduced || event.pointerType !== 'mouse') return
      const box = event.currentTarget.getBoundingClientRect()
      if (!box.width || !box.height) return
      pointer.set(1 - 2 * (event.clientX - box.left) / box.width, 2 * (event.clientY - box.top) / box.height - 1)
    }}>
    <LandscapeCanvas cameraTilt={false} reactivity={props.reactivity} quality={props.quality} reducedMotion={reduced}
      fallback={<p className="lavender-fallback">Lavender Peaks needs WebGL. Audio still works.</p>}>
      <Ridge {...props} reduced={reduced} pointer={pointer} />
    </LandscapeCanvas>
    <div className="lavender-brand" aria-hidden="true">Lavender Peaks</div>
  </section>
}

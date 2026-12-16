import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react'
import { useFrame, useLoader, useThree } from '@react-three/fiber'
import { DoubleSide, FileLoader, SRGBColorSpace, TextureLoader, Vector2, Vector4, type ShaderMaterial } from 'three'
import { LandscapeCanvas } from '../../engine/LandscapeCanvas'
import type { GraphicsQuality } from '../../engine/quality'
import { meadowGeometry, rangeGeometry, windflowerFrame } from './windflowerGeometry'
import * as shader from './windflowerShaders'
import type { MusicFeatureReader } from '../../audio/musicFeatures'
import { createLavenderResponse, updateLavenderResponse } from './response'
import { createWindflowerResponse, updateWindflowerResponse } from './windflowerResponse'
import { CORONA_SETTINGS, createCorona, updateCorona } from './corona'
import { createSunPulse, updateSunPulse } from './sunPulse'
import { createIllumination, updateIllumination } from './illumination'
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
  const skyMaterial = useRef<ShaderMaterial>(null)
  const response = useRef(createLavenderResponse())
  const field = useMemo(() => createWindflowerResponse(), [])
  const sunPulse = useRef(createSunPulse())
  const corona = useRef(createCorona())
  const illumination = useRef(createIllumination())
  const [sky, valley, meadow] = useLoader(TextureLoader, textures)
  const [ranges, flowers] = useLoader(BinaryLoader, [path+'ranges.bin', path+'flowers.bin'])
  const terrain = useMemo(() => rangeGeometry(ranges), [ranges])
  const { plants, pollen } = useMemo(() => meadowGeometry(flowers), [flowers])
  const { width, height } = useThree(state => state.size)
  const dpr = useThree(state => state.viewport.dpr)
  // Fiber copies uniform wrappers, so share the underlying vector across
  // materials. Its components are the loop angle and mist crossfade.
  const breeze = useMemo(() => new Vector2(0, 1), [])
  const weather = useMemo(() => new Vector2(), [])
  const look = useMemo(() => new Vector2(), [])
  const uniforms = useMemo(() => {
    for (const texture of [sky, valley, meadow]) texture.colorSpace = SRGBColorSpace
    const frame = new Vector4(...windflowerFrame(width / height))
    return {
      frame: { value: frame }, breeze: { value: breeze }, pixels: { value: height * dpr / 600 },
      weather: { value: weather }, look: { value: look },
      sky: { value: sky }, valley: { value: valley }, meadow: { value: meadow },
    }
  }, [breeze, weather, look, width, height, dpr, sky, valley, meadow])
  const skyUniforms = useMemo(() => ({
    ...uniforms,
    sunPulse: { value: 0 },
    coronaBassPulses: { value: new Float32Array(6) },
    coronaTime: { value: 0 }, coronaEnvelope: { value: 0 }, coronaDetail: { value: 0 },
    coronaLowAccent: { value: 0 }, coronaMidAccent: { value: 0 }, coronaHighAccent: { value: 0 },
    coronaMotion: { value: 1 }, coronaSunRadius: { value: CORONA_SETTINGS.sunRadius },
    coronaRadiusRatio: { value: CORONA_SETTINGS.maximumRadiusRatio },
    coronaBaseAmplitude: { value: CORONA_SETTINGS.baseAmplitude }, coronaMaxAmplitude: { value: CORONA_SETTINGS.maximumAmplitude },
    coronaBaseOpacity: { value: CORONA_SETTINGS.restingOpacity }, coronaMaxOpacity: { value: CORONA_SETTINGS.maximumOpacity },
    coronaLight: { value: 0 },
  }), [uniforms])
  useFrame((_, delta) => {
    if (reduced) look.set(0, 0)
    else look.lerp(pointer, 1 - Math.exp(-6 * Math.min(delta, .05)))
    updateLavenderResponse(response.current, musicFeatures, delta, performance.now() / 1000, reactivity, reduced)
    updateWindflowerResponse(field, response.current, delta, reactivity, reduced)
    weather.set(field.mist, field.pollen)
    updateCorona(corona.current, response.current, delta, reactivity, reduced)
    updateSunPulse(sunPulse.current, response.current, delta, reactivity, reduced)
    updateIllumination(illumination.current, corona.current, response.current.fresh, delta, reactivity, reduced)
    if (skyMaterial.current) {
      const u = skyMaterial.current.uniforms, state = corona.current
      u.sunPulse.value = sunPulse.current.value
      u.coronaBassPulses.value.set(state.pulseUniforms)
      u.coronaTime.value = state.time
      u.coronaEnvelope.value = state.envelope
      u.coronaDetail.value = state.detail
      u.coronaLowAccent.value = state.lowAccent
      u.coronaMidAccent.value = state.midAccent
      u.coronaHighAccent.value = state.highAccent
      u.coronaMotion.value = state.motion
      u.coronaBaseOpacity.value = reduced ? CORONA_SETTINGS.reducedOpacity : CORONA_SETTINGS.restingOpacity
      u.coronaLight.value = illumination.current.coronaLight
    }
    if (reduced) return
    const angle = (breeze.x + Math.min(delta, .25) * Math.PI / 4) % (2*Math.PI)
    breeze.set(angle, .5 + .5 * Math.cos(angle))
  })
  useEffect(() => () => {
    terrain.dispose()
    pollen.dispose()
    for (const plant of plants) plant.geometry.dispose()
    // Only the decoded sources stay cached for subsequent visits.
    for (const texture of [sky, valley, meadow]) texture.dispose()
  }, [terrain, pollen, plants, sky, valley, meadow])

  return <>
    <mesh frustumCulled={false} renderOrder={0}>
      <planeGeometry />
      <shaderMaterial ref={skyMaterial} uniforms={skyUniforms} vertexShader={shader.plateVertex} fragmentShader={shader.skyFragment}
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
        <shaderMaterial uniforms={{ ...uniforms, gusts: { value: field.wave }, bend: { value: bend }, lag: { value: lag } }}
          vertexShader={shader.plantsVertex} fragmentShader={shader.plantsFragment}
          transparent side={DoubleSide} forceSinglePass toneMapped={false} />
      </mesh>)}
    {/* Submit once after the last layer. On multisampled ANGLE/OpenGL the
        meadow can otherwise disappear for a frame. flush doesn't wait for the GPU. */}
    <points geometry={pollen} frustumCulled={false} renderOrder={4}
      onAfterRender={renderer => renderer.getContext().flush()}
      geometry-drawRange-count={low ? 64 : pollen.attributes.position.count}>
      <shaderMaterial uniforms={{ ...uniforms, ambientPollen: { value: low ? 0 : 1 } }}
        vertexShader={shader.pollenVertex} fragmentShader={shader.pollenFragment}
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
  return <section className="lavender-stage" aria-label="Lavender Peaks, lavender above a misty valley at dawn"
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

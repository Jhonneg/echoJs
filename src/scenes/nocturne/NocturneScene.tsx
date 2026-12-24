import { createDistrict, STREET_SCALE, type District } from './district'
import { Crossing } from './Crossing'
import { Street } from './Street'
import { LightingDriver } from './LightingDriver'
import { IndustrialBuildings } from './WallSurface'
import { Atmosphere } from './Atmosphere'
import { WetGround } from './WetGround'
import { NOCTURNE_LIGHT_COLORS, type NocturneLighting, type NocturneLightingMode } from './lighting'
import { Component, useEffect, useRef, useSyncExternalStore, type ReactNode, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { createViewMotion, updateViewMotion } from '../crimson-horizon/cameraMotion'
import type { MusicFeatureReader } from '../../audio/musicFeatures'
import { LandscapeCanvas } from '../../engine/LandscapeCanvas'
import type { GraphicsQuality } from '../../engine/quality'
import { ArchitectureDetails, BridgeStructure, CableFallback, StreetEndStructure, StreetMidStructure } from './ArchitectureDetails'
import { ModelPart } from './NocturneModels'
import { Glow } from './Glow'
import { CITY_VIEW } from './skyline'
import { Skyline } from './Skyline'
import { Moon } from './Moon'
import { Rain } from './Rain'
import { Steam } from './Steam'
import { Figure } from './Figure'
import './nocturne.css'

// Metres; negative Z runs down the alley. Keep composition tuning local to Nocturne.
const layout = { width: 6, depth: 52, bridgeZ: -8, clearance: 4.5 }
type BoxProps = { position: [number, number, number], size: [number, number, number], color?: string }
function Block({ position, size, color = '#303940' }: BoxProps) {
  return <mesh position={position}><boxGeometry args={size} /><meshStandardMaterial color={color} roughness={1} /></mesh>
}
function Architecture() {
  return <>
    <IndustrialBuildings />
    {/* Static cool visibility floor; independent of fixture energy and Reactivity. */}
    <ambientLight name="nocturne-readability-fill" color="#708a9e" intensity={0.35} />
    <hemisphereLight args={['#a2b1bd', '#737b81', 2.2]} />
    <directionalLight position={[-2, 12, 4]} intensity={0.9} color="#bac5cc" />
    <Block position={[0, -0.15, -23]} size={[18, 0.3, 64]} color="#12191e" />
    {[-1, 1].map(side => <Block key={side} position={[side * 2.85, 0.12, -23]} size={[0.3, 0.24, 60]} color="#263039" />)}
  </>
}
/** NB05: the old pillars, wall beams and ground-floor fixtures, in street coordinates, until street-mid.glb loads. */
function StreetMidFallback() {
  return <group scale={[STREET_SCALE, 1, 1]}>
    {[-1, 1].map(side => [0, 1, 2, 3, 4, 5].map(index => {
      const z = 2 - index * 10
      return <group key={`${side}-${index}`}>
        <Block position={[side * 2.93, 4, z + 4.6]} size={[0.28, 8, 0.45]} color="#1a242c" />
        <Block position={[side * 2.88, 7.6, z]} size={[0.3, 0.28, 9.8]} color="#1a242c" />
      </group>
    }))}
    <StreetMidStructure />
  </group>
}
/** NB04: the old end wall, gate and shaft, in street coordinates, until street-end.glb loads. */
function StreetEndFallback() {
  return <group scale={[STREET_SCALE, 1, 1]}>
    <Block position={[0, 9, -layout.depth]} size={[15, 18, 1]} color="#141e27" />
    {[-1.3, 1.3].map(x => <Block key={x} position={[x, 2, -layout.depth + 0.8]} size={[0.18, 4, 0.3]} color="#283640" />)}
    <Block position={[0, 4, -layout.depth + 0.8]} size={[2.8, 0.2, 0.3]} color="#283640" />
    <StreetEndStructure />
  </group>
}
const motionQuery = '(prefers-reduced-motion: reduce)'
function subscribeReducedMotion(onChange: () => void) {
  const preference = window.matchMedia(motionQuery)
  preference.addEventListener('change', onChange)
  return () => preference.removeEventListener('change', onChange)
}
function getReducedMotion() { return window.matchMedia(motionQuery).matches }
function MouseCamera({ target, reducedMotion, district }: { district: RefObject<District>, target: RefObject<{ x: number, y: number }>, reducedMotion: boolean }) {
  const view = useRef(createViewMotion())
  useFrame(({ camera }, delta) => {
    updateViewMotion(view.current, target.current, delta, reducedMotion)
    // Close walls amplify parallax: use a quarter of Crimson’s world-space range.
    const t = reducedMotion ? 0 : district.current.clock
    camera.position.set(view.current.x * 0.25 + Math.sin(t * 0.16) * 0.12,
      1.2 + view.current.y * 0.25 + Math.sin(t * 0.23) * 0.06, 5)
    camera.lookAt(0, 1.2 + Math.tan(CITY_VIEW.pitch) * 57, -52)
  })
  return null
}
class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? <p className="nocturne-fallback">Nocturne stopped displaying. Choose another landscape below, or reload the page to try again.</p> : this.props.children }
}
export default function NocturneScene({ musicFeatures, quality, lighting, lightingMode, reactivity }: { musicFeatures: MusicFeatureReader, quality: GraphicsQuality, lighting: NocturneLighting, lightingMode: NocturneLightingMode, reactivity: number }) {
  const reducedMotion = useSyncExternalStore(subscribeReducedMotion, getReducedMotion, () => true)
  const district = useRef(createDistrict())
  const target = useRef({ x: 0, y: 0 })
  useEffect(() => {
    const reset = () => { target.current.x = 0; target.current.y = 0 }
    window.addEventListener('blur', reset)
    return () => window.removeEventListener('blur', reset)
  }, [])
  return <section className="nocturne-stage" aria-label="Nocturne: a three-dimensional industrial alley preview"
    onPointerMove={event => {
      if (event.pointerType !== 'mouse' || reducedMotion) return
      const bounds = event.currentTarget.getBoundingClientRect()
      target.current.x = Math.max(-1, Math.min(1, (event.clientX - bounds.left) / bounds.width * 2 - 1))
      target.current.y = Math.max(-1, Math.min(1, 1 - (event.clientY - bounds.top) / bounds.height * 2))
    }}
    onPointerLeave={() => { target.current.x = 0; target.current.y = 0 }}>
    <SceneBoundary>
      <LandscapeCanvas reactivity={0} reducedMotion={reducedMotion} cameraTilt={false} quality={quality}
        projection="perspective" camera={{ position: [0, 1.2, 5], rotation: [CITY_VIEW.pitch, 0, 0], fov: CITY_VIEW.fov, near: 0.1, far: CITY_VIEW.far }} frameloop="always"
        fallback={<p className="nocturne-fallback">Nocturne can’t be shown because this browser can’t use WebGL. Audio still works: use the controls below to choose audio or another landscape.</p>}>
        <MouseCamera target={target} reducedMotion={reducedMotion} district={district} />
        <color attach="background" args={['#273361']} />
        <Moon />
        <Skyline district={district} />
        <Atmosphere />
        <group scale={[STREET_SCALE, 1, 1]}>
          <Architecture />
          <ArchitectureDetails />
          <ModelPart file="crossing" piece="bridge" fallback={<>
            <Block position={[0, layout.clearance + 0.22, layout.bridgeZ]} size={[layout.width + 0.4, 0.44, 2.1]} color="#26313a" />
            <BridgeStructure />
          </>} />
        </group>
        {/* NB04: modelled in world metres, outside the stretched group; the shaft's panes stay in ArchitectureDetails. */}
        <ModelPart file="street-end" piece="structure" fallback={<StreetEndFallback />} />
        <ModelPart file="street-end" piece="cables" fallback={<group scale={[STREET_SCALE, 1, 1]}><CableFallback /></group>} />
        {/* NB05: seven repeated units, merged into one draw on load; the wall lights stay in ArchitectureDetails. */}
        <ModelPart file="street-mid" piece="structure" fallback={<StreetMidFallback />} />
        <Street district={district} reducedMotion={reducedMotion} />
        <Crossing district={district} />
        <Figure district={district} reducedMotion={reducedMotion} />
        <WetGround quality={quality} reducedMotion={reducedMotion} />
        <Rain quality={quality} reducedMotion={reducedMotion} />
        <Steam district={district} quality={quality} reducedMotion={reducedMotion} />
        <group name="nocturne-light-spill" scale={[STREET_SCALE, 1, 1]}>
          <pointLight name="magenta-fixture-spill" position={[2.1, 2.8, -3]} color={NOCTURNE_LIGHT_COLORS.magenta} intensity={50} distance={13} decay={2} />
          <pointLight name="magenta-bridge-spill" position={[0, 3.9, -7.1]} color={NOCTURNE_LIGHT_COLORS.magenta} intensity={40} distance={13} decay={2} />
          <pointLight name="cyan-window-spill" position={[-2.1, 5.8, 0.1]} color={NOCTURNE_LIGHT_COLORS.cyan} intensity={65} distance={14} decay={2} />
          <pointLight name="cyan-panel-spill" position={[2.1, 4.75, -15]} color={NOCTURNE_LIGHT_COLORS.cyan} intensity={40} distance={12} decay={2} />
          <pointLight name="cyanPanel-left-spill" position={[-2.35, 2.65, -7.3]} color={NOCTURNE_LIGHT_COLORS.cyan} intensity={30} distance={9} decay={2} />
          <pointLight name="violet-near-spill" position={[2.6, 4.8, -4.3]} color={NOCTURNE_LIGHT_COLORS.violet} intensity={12} distance={7} decay={2} />
          <pointLight name="violet-far-spill" position={[-2.6, 4.8, -14.3]} color={NOCTURNE_LIGHT_COLORS.violet} intensity={12} distance={7} decay={2} />
        </group>
        <LightingDriver district={district} musicFeatures={musicFeatures} mode={lightingMode} manual={lighting} reactivity={reactivity} reducedMotion={reducedMotion} />
        <Glow quality={quality} />
      </LandscapeCanvas>
    </SceneBoundary>
    <div className="nocturne-brand" aria-hidden="true">Nocturne</div>
  </section>
}

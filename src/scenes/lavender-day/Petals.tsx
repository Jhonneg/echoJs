import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { type Mesh } from 'three'
import type { GraphicsQuality } from '../../engine/quality'
import { ORDER, type DayUniforms } from './frame'
import { createCourse, createCurtainMesh, createPetalMesh, createRiverMesh } from './petalsGeometry'
import { FEW, hovering } from './petalsPath'
import { curtainFragment, curtainVertex, petalsFragment, petalsVertex, riverFragment, riverVertex } from './petalsShaders'

const PETALS = { low: 7000, standard: 16000 }, SIZE = { low: 1.75, standard: 1.4 }

/** Petals torn from the lavender, and the curtain of silk they hang in the sky. The graphics card works out every position. */
export function Petals({ uniforms, quality }: { uniforms: DayUniforms, quality: GraphicsQuality }) {
  const petals = useRef<Mesh>(null), curtain = useRef<Mesh>(null), river = useRef<Mesh>(null), low = quality === 'low', count = low ? PETALS.low : PETALS.standard
  const course = useMemo(() => createCourse(), [])
  const all = useMemo(() => ({ course: { value: course }, frame: uniforms.frame, look: uniforms.look, clock: uniforms.clock, light: uniforms.light, gust: uniforms.gust, petals: uniforms.petals }), [course, uniforms])
  const flock = useMemo(() => createPetalMesh(count), [count])
  const cloth = useMemo(() => createCurtainMesh(low ? 180 : 300, low ? 16 : 26), [low])
  const strip = useMemo(() => createRiverMesh(), [])
  useEffect(() => () => course.dispose(), [course])
  useEffect(() => () => flock.dispose(), [flock])
  useEffect(() => () => cloth.dispose(), [cloth])
  useEffect(() => () => strip.dispose(), [strip])
  // The first pictures draw everything, though none of it shows yet, so that the graphics card is ready before a drop needs it.
  const warm = useRef({ count: 0, left: 0 })
  useFrame(() => {
    if (warm.current.count !== count) warm.current = { count, left: 4 }
    const warming = warm.current.left > 0, flying = warming || uniforms.petals.value.x >= 0, hover = uniforms.petals.value.z > 0
    if (warming) warm.current.left--
    if (petals.current) {
      petals.current.visible = flying || hover || uniforms.gust.value.w >= 0
      ;(petals.current.geometry as typeof flock).instanceCount = flying ? count : hover ? hovering(count) : FEW
    }
    if (curtain.current) curtain.current.visible = flying
    if (river.current) river.current.visible = flying
  })
  const size = low ? SIZE.low : SIZE.standard, petalsShader = useMemo(() => petalsVertex.replace('SIZE', size.toFixed(3)), [size])
  return <>
    <mesh ref={curtain} geometry={cloth} frustumCulled={false} renderOrder={ORDER.curtain} visible={false}>
      <shaderMaterial uniforms={all} vertexShader={curtainVertex} fragmentShader={curtainFragment} transparent depthWrite={false} toneMapped={false} side={2} />
    </mesh>
    <mesh ref={river} geometry={strip} frustumCulled={false} renderOrder={ORDER.river} visible={false}>
      <shaderMaterial uniforms={all} vertexShader={riverVertex} fragmentShader={riverFragment} transparent depthWrite={false} toneMapped={false} side={2} />
    </mesh>
    <mesh ref={petals} geometry={flock} frustumCulled={false} renderOrder={ORDER.petals} visible={false}>
      <shaderMaterial key={quality} uniforms={all} vertexShader={petalsShader} fragmentShader={petalsFragment} transparent depthWrite={false} toneMapped={false} side={2} />
    </mesh>
  </>
}

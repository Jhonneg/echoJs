import { Component, Suspense, useEffect, useMemo, type ReactNode } from 'react'
import { useLoader } from '@react-three/fiber'
import type { Mesh, MeshStandardMaterial, Object3D } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { STREET_SCALE } from './district'

// NB01: the bridge structure, track and train bodies modelled and baked in Blender
// (scripts/nocturne-crossing.py). Every light stays in code; these meshes replace only unlit
// structure. Until the file loads, or if it fails, each mount point keeps its original boxes.
const CROSSING_URL = `${import.meta.env.BASE_URL}models/nocturne/crossing.glb`
type Piece = 'bridge' | 'track' | 'train'

class KeepFallback extends Component<{ fallback: ReactNode, children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? this.props.fallback : this.props.children }
}

/** Shows one piece of the crossing model, or nothing once loaded when `piece` is null. */
export function CrossingPart({ piece, fallback }: { piece: Piece | null, fallback: ReactNode }) {
  return <KeepFallback fallback={fallback}>
    <Suspense fallback={fallback}><CrossingModel piece={piece} /></Suspense>
  </KeepFallback>
}

function CrossingModel({ piece }: { piece: Piece | null }) {
  const { scene } = useLoader(GLTFLoader, CROSSING_URL)
  const part = useMemo(() => piece && crossingPiece(scene, piece), [scene, piece])
  // The loader keeps the file cached for the next visit; free only the GPU copies here.
  useEffect(() => () => part?.dispose(), [part])
  if (!part || !piece) return null
  const mesh = <mesh name={`crossing-${piece}`} geometry={part.geometry} material={part.material} dispose={null} />
  // The bridge is modelled in world metres but mounts inside the horizontally stretched street.
  return piece === 'bridge' ? <group scale={[1 / STREET_SCALE, 1, 1]}>{mesh}</group> : mesh
}

function crossingPiece(scene: Object3D, piece: Piece) {
  const nodes = scene.children.filter(node => node.name === `crossing-${piece}` || node.name.startsWith(`crossing-${piece}-`)) as Mesh[]
  if (!nodes.length) throw new Error(`crossing model has no ${piece}`)
  const material = nodes[0].material as MeshStandardMaterial
  // The three cars share one mesh; merged with the cab, the train draws in one call.
  const merged = nodes.length > 1 ? mergeGeometries(nodes.map(node => node.geometry.clone().applyMatrix4(node.matrix))) : null
  if (nodes.length > 1 && !merged) throw new Error(`crossing ${piece} parts do not merge`)
  const geometry = merged ?? nodes[0].geometry
  return {
    geometry, material,
    dispose() {
      geometry.dispose()
      material.aoMap?.dispose()
      material.dispose()
    },
  }
}

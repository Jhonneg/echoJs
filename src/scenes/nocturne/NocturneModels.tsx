import { Component, Suspense, useEffect, useMemo, type ReactNode } from 'react'
import { useLoader } from '@react-three/fiber'
import type { Mesh, MeshStandardMaterial, Object3D } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { STREET_SCALE } from './district'

// Unlit structure modelled and baked in Blender: NB01's bridge, track and train bodies
// (scripts/nocturne-crossing.py), the two sides of the street (NB02 scripts/nocturne-street.py,
// NB03 scripts/nocturne-street-left.py), the street end with the cables (NB04
// scripts/nocturne-street-end.py, which now closes on a station entrance), the mid-street ground
// floor, pillars and beams (NB05 scripts/nocturne-street-mid.py) and the figure waiting past the
// bridge (scripts/nocturne-figure.py).
// Every light stays in code. Until a file loads, or if it fails, each mount point keeps its boxes.
type Pieces = {
  crossing: 'bridge' | 'track' | 'train', 'street-right': 'structure', 'street-left': 'structure', 'street-end': 'structure' | 'cables',
  'street-mid': 'structure', figure: 'body' | 'umbrella'
}
type File = keyof Pieces

class KeepFallback extends Component<{ fallback: ReactNode, children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? this.props.fallback : this.props.children }
}

/** Shows one piece of a model file, or nothing once loaded when `piece` is null. */
export function ModelPart<F extends File>({ file, piece, fallback }: { file: F, piece: Pieces[F] | null, fallback: ReactNode }) {
  return <KeepFallback fallback={fallback}>
    <Suspense fallback={fallback}><Model file={file} piece={piece} /></Suspense>
  </KeepFallback>
}

function Model({ file, piece }: { file: File, piece: string | null }) {
  const { scene } = useLoader(GLTFLoader, `${import.meta.env.BASE_URL}models/nocturne/${file}.glb`)
  const part = useMemo(() => piece ? modelPiece(scene, `${file}-${piece}`) : null, [scene, file, piece])
  // The loader keeps the file cached for the next visit; free only the GPU copies here.
  useEffect(() => () => part?.dispose(), [part])
  if (!part || !piece) return null
  const mesh = <mesh name={`${file}-${piece}`} geometry={part.geometry} material={part.material} dispose={null} />
  // The bridge is modelled in world metres but mounts inside the horizontally stretched street.
  return file === 'crossing' && piece === 'bridge' ? <group scale={[1 / STREET_SCALE, 1, 1]}>{mesh}</group> : mesh
}

function modelPiece(scene: Object3D, name: string) {
  const nodes = scene.children.filter(node => node.name === name || node.name.startsWith(`${name}-`)) as Mesh[]
  if (!nodes.length) throw new Error(`no ${name} in the model file`)
  const material = nodes[0].material as MeshStandardMaterial
  // Copies that share a mesh (the three cars, NB05's repeated wall units) merge into one draw call.
  const merged = nodes.length > 1 ? mergeGeometries(nodes.map(node => node.geometry.clone().applyMatrix4(node.matrix))) : null
  if (nodes.length > 1 && !merged) throw new Error(`${name} parts do not merge`)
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

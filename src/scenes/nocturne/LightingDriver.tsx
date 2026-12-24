import type { RefObject } from 'react'
import type { SpatialChannel } from './spatial'
import { BRIDGE_SEGMENTS } from './bridge'
import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Color, Fog, InstancedBufferAttribute, Mesh, MeshStandardMaterial, PointLight, ShaderMaterial, type Object3D } from 'three'
import type { MusicFeatureReader } from '../../audio/musicFeatures'
import { NOCTURNE_LIGHT_COLORS, type NocturneLighting, type NocturneLightingMode } from './lighting'
import {
  applyNocturneVisualState, createNocturneVisualState, updateNocturneVisualState,
  type NocturneVisualChannel, type NocturneVisualTargets,
} from './visualState'
import { DOORWAY, GLOW_IDLE, doorwayLevel, gateHazeGain, glowActivity, hazeLevels, sceneLightLevel } from './effects'
import { steamScroll, steamTime } from './steam'
import { updateGrid } from './grid'
import { updateSigns } from './signs'
import { updateDistrict, type District } from './district'

type FixtureHaze = { material: ShaderMaterial, color: Color }
type LightingTargets = NocturneVisualTargets & { gate: MeshStandardMaterial, sign: MeshStandardMaterial, doorway: PointLight, haze: ShaderMaterial, fog: Fog, depth: PointLight,
  alley: ShaderMaterial, sky: ShaderMaterial,
  fixtureHaze: Record<'magenta' | 'cyan' | 'bridge', FixtureHaze>, hazeMeshes: Object3D[] }
const emitterChannels = [
  ['magenta', 'magentaMain'], ['magentaSecondary', 'magentaSecondary'], ['cyan', 'cyanWindows'], ['cyanDetails', 'cyanDetails'], ['cyanPanel', 'cyanPanel'], ['violet', 'violet'], ['violetSecondary', 'violetSecondary'],
] as const

export function LightingDriver({ district, musicFeatures, mode, manual, reactivity, reducedMotion }: {
  district: RefObject<District>, musicFeatures: MusicFeatureReader, mode: NocturneLightingMode, manual: NocturneLighting, reactivity: number, reducedMotion: boolean,
}) {
  const scene = useThree(state => state.scene)
  const visual = useRef(createNocturneVisualState())
  const palette = useMemo(() => ({
    magenta: new Color(NOCTURNE_LIGHT_COLORS.magenta), cyan: new Color(NOCTURNE_LIGHT_COLORS.cyan), violet: new Color(NOCTURNE_LIGHT_COLORS.violet),
    doorway: new Color(...DOORWAY.color), glow: new Color(), scratch: new Color(), baseline: new Color('#05070b'),
  }), [])
  const targets = useRef<LightingTargets | null>(null)
  useLayoutEffect(() => {
    const lights: { channel: NocturneVisualChannel, light: PointLight, full: number }[] = []
    for (const [group, channel] of emitterChannels) {
      scene.getObjectByName('nocturne-light-spill')?.traverse(object => {
        if (object instanceof PointLight && object.name.startsWith(`${group}-`)) {
          const lightChannel = object.name === 'magenta-bridge-spill' ? 'bridge'
            : object.name === 'cyan-panel-spill' ? 'cyanDetails'
            : object.name === 'violet-far-spill' ? 'violetSecondary' : channel
          lights.push({ channel: lightChannel, light: object, full: object.intensity })
        }
      })
    }
    targets.current = {
      emitters: [
        ...emitterChannels.map(([group, channel]) => {
          const mesh = scene.getObjectByName(`nocturne-${group}`) as Mesh
          const attribute = mesh.geometry.getAttribute('nocturneLevel') as InstancedBufferAttribute | undefined
          return { channel, material: mesh.material as MeshStandardMaterial,
            instances: attribute ? { channel: channel as SpatialChannel, indices: mesh.userData.nocturneSpatialIndices as Uint8Array,
              attribute: attribute as InstancedBufferAttribute & { array: Float32Array } } : undefined }
        }),
        { channel: 'bridge', material: (scene.getObjectByName('nocturne-steel') as Mesh).material as MeshStandardMaterial,
          instances: { channel: 'bridge', scale: .16,
            indices: scene.getObjectByName('nocturne-steel')!.userData.nocturneSpatialIndices as Uint8Array,
            attribute: (scene.getObjectByName('nocturne-steel') as Mesh).geometry.getAttribute('nocturneLevel') as InstancedBufferAttribute & { array: Float32Array } } },
        // NT22: the far-left violet strip follows its group, times the flicker factor.
        { channel: 'violetSecondary', flicker: true, material: (scene.getObjectByName('nocturne-violetFlicker') as Mesh).material as MeshStandardMaterial },
        ...Array.from({ length: BRIDGE_SEGMENTS }, (_, segment) => ({ channel: 'bridge' as const, segment,
          material: (scene.getObjectByName(`nocturne-bridge${segment}`) as Mesh).material as MeshStandardMaterial })),
      ],
      lights,
      depth: scene.getObjectByName('nocturne-depth-spill') as PointLight,
      sky: (scene.getObjectByName('nocturne-skyline-glow') as Mesh).material as ShaderMaterial,
      alley: (scene.getObjectByName('nocturne-haze-alley') as Mesh).material as ShaderMaterial,
      gate: (scene.getObjectByName('nocturne-gate-light') as Mesh).material as MeshStandardMaterial,
      sign: (scene.getObjectByName('nocturne-gate-sign') as Mesh).material as MeshStandardMaterial,
      doorway: scene.getObjectByName('nocturne-doorway-spill') as PointLight,
      haze: (scene.getObjectByName('nocturne-gate-haze') as Mesh).material as ShaderMaterial,
      fog: scene.fog as Fog,
      // NT16 fixture haze: each glow follows its own fixture's level.
      fixtureHaze: Object.fromEntries((['magenta', 'cyan', 'bridge'] as const).map(name => {
        const mesh = scene.getObjectByName(`nocturne-haze-${name}`) as Mesh
        return [name, { material: mesh.material as ShaderMaterial, color: mesh.userData.hazeColor as Color }]
      })) as LightingTargets['fixtureHaze'],
      hazeMeshes: [] as Object3D[],
    }
    scene.traverse(object => { if (object.name.startsWith('nocturne-haze-')) targets.current!.hazeMeshes.push(object) })
    return () => { targets.current = null }
  }, [scene])
  useFrame(({ clock }, delta) => {
    const bound = targets.current
    if (!bound) return
    const state = visual.current
    updateNocturneVisualState(state, musicFeatures, mode, manual, reactivity, reducedMotion, delta, performance.now() / 1000)
    const gain = mode === 'manual' ? 0 : reactivity
    updateDistrict(district.current, state.song, delta, gain, reducedMotion,
      state.channels.magentaMain.level, state.bassHit, state.channels.cyanPanel.level)
    updateGrid(district.current.grid, state, delta, gain, reducedMotion)
    updateSigns(district.current.signs, state.bassHit, state.song.build, state.song.structure.drops, delta, gain, reducedMotion)
    applyNocturneVisualState(bound, state)
    const { glow, scratch } = palette
    glow.copy(palette.magenta).multiplyScalar(state.atmosphere.magenta)
    glow.add(scratch.copy(palette.cyan).multiplyScalar(state.atmosphere.cyan))
    glow.add(scratch.copy(palette.violet).multiplyScalar(state.atmosphere.violet))
    // The station keeps its own warm light; the street's cool mix goes on colouring the fog.
    const doorway = doorwayLevel(state.atmosphere.level)
    bound.gate.emissive.copy(palette.doorway).multiplyScalar(doorway)
    bound.sign.emissive.copy(palette.doorway).multiplyScalar(doorway * DOORWAY.sign.level)
    bound.doorway.color.copy(palette.doorway)
    bound.doorway.intensity = DOORWAY.spill.intensity * doorway
    const haze = scratch.copy(palette.doorway).multiplyScalar(doorway * DOORWAY.haze)
    bound.haze.uniforms.glow.value.copy(haze).multiplyScalar(gateHazeGain(haze))
    bound.depth.intensity = 18 * state.environment.depthLight
    const { build, clear, breakdown } = state.song
    // Mist catches the first surge. A slower sky response follows the clearing fog.
    bound.sky.uniforms.charge.value = build
    bound.sky.uniforms.release.value = clear * clear
    bound.sky.uniforms.quiet.value = breakdown
    bound.alley.uniforms.drift.value = steamScroll(steamTime(clock.elapsedTime, reducedMotion) * .31)
    bound.fog.near = state.atmosphere.fogNear
    bound.fog.far = state.atmosphere.fogFar
    bound.fog.color.copy(glow).multiplyScalar(0.018).add(palette.baseline)
    glowActivity.level = sceneLightLevel(state)
    // NT16 haze adds nothing while every light is off; skip drawing it then.
    const hazeOn = glowActivity.level >= GLOW_IDLE
    for (const mesh of bound.hazeMeshes) Object.assign(mesh, { visible: hazeOn })
    const levels = hazeLevels(state)
    for (const name of ['magenta', 'cyan', 'bridge'] as const) {
      const target = bound.fixtureHaze[name]
      target.material.uniforms.glow.value.copy(target.color).multiplyScalar(levels[name])
    }
  }, -1) // Update before the main camera/render and its planar reflection pass.
  return null
}

import { useEffect, useMemo, useSyncExternalStore } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Vector2 } from 'three'
import type { MusicFeatureReader } from '../../audio/musicFeatures'
import { LandscapeCanvas } from '../../engine/LandscapeCanvas'
import type { GraphicsQuality } from '../../engine/quality'
import { Backdrop } from './Backdrop'
import { Breeze } from './Breeze'
import { createDayUniforms, fitDay, type DayUniforms } from './frame'
import { Meadow } from './Meadow'
import { Petals } from './Petals'
import { applyDayStory, createDayStory, updateDayStory } from './story'
import './lavender-day.css'

const query = '(prefers-reduced-motion: reduce)'
function subscribe(change: () => void) {
  const media = window.matchMedia(query)
  media.addEventListener('change', change)
  return () => media.removeEventListener('change', change)
}
function reducedMotion() { return window.matchMedia(query).matches }

type Props = { musicFeatures: MusicFeatureReader, reactivity: number, quality: GraphicsQuality }

// Development only: scripts/shot-lavender-day.ts holds the scene at a chosen moment.
type Pose = Partial<Record<'clock' | 'air' | 'light' | 'gust' | 'petals' | 'look', number[]> & Record<'kicks' | 'notes', number[][]>>
function hold(uniforms: DayUniforms, pose: Pose) {
  for (const key of ['clock', 'air', 'light', 'gust', 'petals', 'look'] as const) if (pose[key]) uniforms[key].value.fromArray(pose[key])
  for (const key of ['kicks', 'notes'] as const) pose[key]?.forEach((values, i) => uniforms[key].value[i]?.fromArray(values))
}

function Landscape({ quality, musicFeatures, reactivity, reduced, pointer }: Props & { reduced: boolean, pointer: Vector2 }) {
  const uniforms = useMemo(() => createDayUniforms(), [])
  const story = useMemo(() => createDayStory(), [])
  const aim = useMemo(() => new Vector2(), [])
  const { width, height } = useThree(state => state.size)
  const dpr = useThree(state => state.viewport.dpr)
  useFrame((_, delta) => {
    fitDay(uniforms, width, height, dpr)
    updateDayStory(story, musicFeatures, delta, performance.now() / 1000, reactivity, reduced)
    applyDayStory(story, uniforms)
    if (reduced) aim.set(0, 0)
    else aim.lerp(pointer, 1 - Math.exp(-6 * Math.min(delta, .05)))
    uniforms.look.value.copy(aim)
    if (import.meta.env.DEV) {
      const pose = (window as unknown as { __lavenderDay?: Pose }).__lavenderDay
      if (pose) hold(uniforms, pose)
    }
  }, -1)
  return <>
    <Backdrop uniforms={uniforms} quality={quality} />
    <Meadow uniforms={uniforms} quality={quality} />
    <Petals uniforms={uniforms} quality={quality} />
    <Breeze uniforms={uniforms} quality={quality} />
  </>
}

export default function LavenderDayScene(props: Props) {
  const reduced = useSyncExternalStore(subscribe, reducedMotion, () => true)
  const pointer = useMemo(() => new Vector2(), [])
  useEffect(() => {
    const reset = () => pointer.set(0, 0)
    reset()
    window.addEventListener('blur', reset)
    return () => window.removeEventListener('blur', reset)
  }, [pointer, reduced])
  return <section className="lavender-day" aria-label="Lavender Peaks, a lavender slope above a sea of clouds and a snowy mountain in pale sunlight"
    onPointerLeave={() => pointer.set(0, 0)}
    onPointerMove={event => {
      if (reduced || event.pointerType !== 'mouse') return
      const box = event.currentTarget.getBoundingClientRect()
      if (!box.width || !box.height) return
      pointer.set(1 - 2 * (event.clientX - box.left) / box.width, 2 * (event.clientY - box.top) / box.height - 1)
    }}>
    <LandscapeCanvas cameraTilt={false} reactivity={props.reactivity} quality={props.quality} reducedMotion={reduced}
      fallback={<p className="lavender-day-fallback">Lavender Peaks needs WebGL. Audio still works.</p>}>
      <Landscape {...props} reduced={reduced} pointer={pointer} />
    </LandscapeCanvas>
    <div className="lavender-day-brand" aria-hidden="true">Lavender Peaks</div>
  </section>
}
